package nu.kson.portfolio.adapter.out.glances;

import nu.kson.portfolio.application.homelab.port.out.MachineStore;
import nu.kson.portfolio.application.homelab.port.out.NodeStatusReader;
import nu.kson.portfolio.application.homelab.port.out.SourceUnavailableException;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.homelab.AllowedNetworks;
import nu.kson.portfolio.domain.homelab.Machine;
import nu.kson.portfolio.domain.homelab.MachineAddress;
import nu.kson.portfolio.domain.homelab.NodeMetrics;
import nu.kson.portfolio.domain.homelab.NodeStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

/**
 * Reads every machine, also the hidden ones, from its Glances API v4, all of them in parallel. The machines are read from the database
 * every time, so a change in admin applies at once. A machine that does not answer is returned offline or resting.
 * It never throws for a machine that is down or slow.
 */
@Component
public class GlancesNodeReader implements NodeStatusReader {

    private static final Logger log = LoggerFactory.getLogger(GlancesNodeReader.class);

    private final MachineStore machines;
    private final GlancesClient glances;
    private final Clock clock;
    /** For all the answers from one machine: 4 s, which must be less than homelab.fetch-timeout (5 s). */
    private final Duration machineTimeout;

    public GlancesNodeReader(MachineStore machines, AllowedNetworks networks, GlancesProperties properties, Clock clock) {
        this.machines = machines;
        this.glances = new GlancesClient(networks, properties.timeout());
        this.clock = clock;
        this.machineTimeout = properties.timeout().multipliedBy(2);
    }

    /** True when the database does not answer: then {@link #readNodes()} fails, and is handled as a source that is down. */
    @Override
    public boolean enabled() {
        try {
            return !machines.all().isEmpty();
        } catch (RuntimeException e) {
            return true;
        }
    }

    /** False when the database does not answer: a machine that may have been hidden is not shown. */
    @Override
    public boolean isVisible(String id) {
        try {
            return machines.all().stream().anyMatch(machine -> machine.id().equals(id) && machine.visible());
        } catch (RuntimeException e) {
            return false;
        }
    }

    @Override
    public List<NodeStatus> readNodes() {
        ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor();
        try {
            long deadline = System.nanoTime() + machineTimeout.toNanos();
            Map<Machine, Future<NodeStatus>> reads = new LinkedHashMap<>();
            for (Machine machine : machines.all()) {
                reads.put(machine, executor.submit(() -> readNode(machine)));
            }

            List<NodeStatus> results = new ArrayList<>();
            for (Map.Entry<Machine, Future<NodeStatus>> read : reads.entrySet()) {
                results.add(resultBefore(deadline, read.getKey(), read.getValue()));
            }
            return results;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new SourceUnavailableException("Interrupted while reading Glances", e);
        } finally {
            executor.shutdownNow(); // does not wait for a machine that is too slow
        }
    }

    /** One machine can never stop the others: when it is too slow, or its answer leads to a bug, it counts as silent. */
    private NodeStatus resultBefore(long deadline, Machine machine, Future<NodeStatus> read) throws InterruptedException {
        try {
            return read.get(Math.max(0, deadline - System.nanoTime()), TimeUnit.NANOSECONDS);
        } catch (TimeoutException e) {
            log.debug("Glances node {} did not answer everything within {}", machine.id(), machineTimeout);
        } catch (ExecutionException e) {
            log.error("Unexpected error while reading {}", machine.id(), e.getCause());
        }
        return NodeStatus.silent(machine);
    }

    private NodeStatus readNode(Machine machine) {
        MachineAddress address = machine.address();
        try {
            GlancesQuicklook quicklook = glances.read(address, "/api/4/quicklook", GlancesQuicklook.class);
            GlancesLoad load = glances.read(address, "/api/4/load", GlancesLoad.class);
            GlancesFs[] fs = glances.read(address, "/api/4/fs", GlancesFs[].class);
            String uptime = glances.readText(address, "/api/4/uptime");
            // Optional: without them the node is still online.
            GlancesSensor[] sensors = glances.readOptional(address, "/api/4/sensors", GlancesSensor[].class);
            GlancesContainer[] containers = glances.readOptional(address, "/api/4/containers", GlancesContainer[].class);

            NodeMetrics metrics = GlancesMapper.toMetrics(machine, quicklook, load, fs, uptime, sensors, containers);
            return NodeStatus.answering(machine, metrics, clock.instant());
        } catch (DomainValidationException e) {
            log.warn("{} is not read: {}", machine.id(), e.getMessage());
        } catch (GlancesException | IllegalArgumentException e) {
            log.debug("Glances node {} unavailable: {}", machine.id(), e.getMessage());
        }
        return NodeStatus.silent(machine);
    }
}
