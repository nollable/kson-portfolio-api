package nu.kson.portfolio.application.homelab;

import nu.kson.portfolio.application.homelab.port.in.GetHomelabSummaryUseCase;
import nu.kson.portfolio.application.homelab.port.in.GetNodeReadingsUseCase;
import nu.kson.portfolio.application.homelab.port.out.ClusterStatusReader;
import nu.kson.portfolio.application.homelab.port.out.NodeStatusReader;
import nu.kson.portfolio.application.homelab.port.out.SensorReader;
import nu.kson.portfolio.application.homelab.port.out.SourceUnavailableException;
import nu.kson.portfolio.domain.homelab.ClusterStatus;
import nu.kson.portfolio.domain.homelab.HomelabStatus;
import nu.kson.portfolio.domain.homelab.HomelabSummary;
import nu.kson.portfolio.domain.homelab.NodeReadings;
import nu.kson.portfolio.domain.homelab.NodeState;
import nu.kson.portfolio.domain.homelab.NodeStatus;
import nu.kson.portfolio.domain.homelab.SensorReading;

import java.lang.System.Logger.Level;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.concurrent.locks.ReentrantLock;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Builds the homelab summary from Home Assistant, Prometheus and Glances, with a short cache.
 *
 * <ul>
 *   <li>All sources are read in parallel on virtual threads, with one shared time limit.
 *       A source that is too slow counts as failed.</li>
 *   <li>Only one thread refreshes at a time. While it does, other callers get the previous
 *       summary instead of waiting. Only the very first callers, when there is nothing cached
 *       yet, wait for the refresh (at most {@code fetchTimeout}).</li>
 *   <li>{@link SourceUnavailableException} is the expected failure and is logged at DEBUG.
 *       Any other exception is a bug and is logged at ERROR with its stack trace.
 *       Either way the source counts as failed.</li>
 * </ul>
 *
 * Logs through {@link System.Logger} so that the application layer stays plain Java;
 * Spring Boot routes it to the normal log.
 */
public class HomelabSummaryService implements GetHomelabSummaryUseCase, GetNodeReadingsUseCase, AutoCloseable {

    static final Duration DEFAULT_FETCH_TIMEOUT = Duration.ofSeconds(5);

    private record Snapshot(HomelabSummary summary, NodeReadings readings, Instant cachedAt) {
    }

    private final SensorReader sensorReader;
    private final ClusterStatusReader clusterReader;
    private final NodeStatusReader nodeReader;
    private final Clock clock;
    private final Duration cacheTtl;
    private final Duration fetchTimeout;
    private final System.Logger log;

    private final ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor();
    private final ReentrantLock refreshLock = new ReentrantLock();

    private volatile Snapshot snapshot;
    private HomelabSummary lastSuccessful; // guarded by refreshLock
    private List<NodeStatus> lastNodes = List.of(); // every machine, guarded by refreshLock

    public HomelabSummaryService(SensorReader sensorReader, ClusterStatusReader clusterReader,
                                 NodeStatusReader nodeReader, Clock clock, Duration cacheTtl) {
        this(sensorReader, clusterReader, nodeReader, clock, cacheTtl, DEFAULT_FETCH_TIMEOUT);
    }

    public HomelabSummaryService(SensorReader sensorReader, ClusterStatusReader clusterReader,
                                 NodeStatusReader nodeReader, Clock clock, Duration cacheTtl, Duration fetchTimeout) {
        this(sensorReader, clusterReader, nodeReader, clock, cacheTtl, fetchTimeout,
                System.getLogger(HomelabSummaryService.class.getName()));
    }

    HomelabSummaryService(SensorReader sensorReader, ClusterStatusReader clusterReader,
                          NodeStatusReader nodeReader, Clock clock, Duration cacheTtl, Duration fetchTimeout, System.Logger log) {
        this.sensorReader = sensorReader;
        this.clusterReader = clusterReader;
        this.nodeReader = nodeReader;
        this.clock = clock;
        this.cacheTtl = cacheTtl;
        this.fetchTimeout = fetchTimeout;
        this.log = log;
    }

    @Override
    public HomelabSummary getSummary() {
        return current().summary();
    }

    @Override
    public NodeReadings getNodeReadings() {
        return current().readings();
    }

    private Snapshot current() {
        Snapshot current = snapshot;
        if (isFresh(current)) {
            return current;
        }
        if (current != null) {
            if (!refreshLock.tryLock()) {
                return current; // another thread is refreshing
            }
        } else {
            refreshLock.lock(); // nothing to serve yet: wait for the first fetch
        }
        try {
            current = snapshot;
            if (isFresh(current)) {
                return current; // refreshed while we waited for the lock
            }
            Instant now = clock.instant();
            snapshot = fetch(now);
            return snapshot;
        } finally {
            refreshLock.unlock();
        }
    }

    @Override
    public void close() {
        executor.shutdownNow();
    }

    private boolean isFresh(Snapshot s) {
        return s != null && clock.instant().isBefore(s.cachedAt().plus(cacheTtl));
    }

    private Snapshot fetch(Instant now) {
        long deadline = System.nanoTime() + fetchTimeout.toNanos();
        boolean nodesEnabled = nodeReader.enabled();
        Future<List<SensorReading>> sensorsFuture = submitIf(sensorReader.enabled(), sensorReader::readSensors);
        Future<ClusterStatus> clusterFuture = submitIf(clusterReader.enabled(), clusterReader::readClusterStatus);
        Future<List<NodeStatus>> nodesFuture = submitIf(nodesEnabled, nodeReader::readNodes);

        Optional<List<SensorReading>> sensors = await(sensorsFuture, deadline, "Home Assistant");
        Optional<ClusterStatus> cluster = await(clusterFuture, deadline, "Prometheus");
        Optional<List<NodeStatus>> nodesRead = await(nodesFuture, deadline, "Glances");
        nodesRead.ifPresent(read -> lastNodes = keepLastKnown(read));
        if (!nodesEnabled) {
            lastNodes = List.of();
        }

        boolean nothingAnswered = sensors.isEmpty() && cluster.isEmpty() && !answered(nodesRead.orElse(List.of()));
        boolean nodesFailed = nodesEnabled && nodesRead.isEmpty();
        NodeReadings readings = new NodeReadings(lastNodes, nothingAnswered || nodesFailed);
        return new Snapshot(summary(now, sensors, cluster, nodesFailed), readings, now);
    }

    /** From the visible machines only, so that nothing about a hidden one can be told from the status either. */
    private HomelabSummary summary(Instant now, Optional<List<SensorReading>> sensors, Optional<ClusterStatus> cluster,
                                   boolean nodesFailed) {
        List<NodeStatus> nodes = nodesFailed ? List.of() : lastNodes.stream().filter(NodeStatus::visible).toList();
        int enabled = count(sensorReader.enabled(), clusterReader.enabled(), nodesFailed || !nodes.isEmpty());
        int succeeded = count(sensors.isPresent(), cluster.isPresent(), answered(nodes));
        if (succeeded == 0) {
            return lastSuccessful != null ? lastKnown(nodes, nodesFailed) : HomelabSummary.offline(now);
        }
        boolean noOutage = nodes.stream().noneMatch(n -> n.state() == NodeState.OFFLINE);
        HomelabStatus status = succeeded == enabled && noOutage
                ? HomelabStatus.ONLINE
                : HomelabStatus.DEGRADED;
        HomelabSummary result = new HomelabSummary(status, sensors.orElse(List.of()), cluster.orElse(null), nodes, now, false);
        lastSuccessful = result;
        return result;
    }

    /** A machine that is resting is not a failure. When others are down too, the network may be what failed. */
    private static boolean answered(List<NodeStatus> nodes) {
        boolean allResting = !nodes.isEmpty() && nodes.stream().allMatch(n -> n.state() == NodeState.RESTING);
        return allResting || nodes.stream().anyMatch(NodeStatus::online);
    }

    private <T> Future<T> submitIf(boolean enabled, Callable<T> read) {
        return enabled ? executor.submit(read) : null;
    }

    private static int count(boolean... values) {
        int count = 0;
        for (boolean value : values) {
            if (value) count++;
        }
        return count;
    }

    /**
     * The last successful summary, with the machines as they are set up now: one that has been removed or hidden in admin
     * is gone even though nothing answers. When the machines could not be read either, they are as they were.
     */
    private HomelabSummary lastKnown(List<NodeStatus> nodes, boolean nodesFailed) {
        if (nodesFailed) {
            List<NodeStatus> stillVisible = lastSuccessful.nodes().stream().filter(n -> nodeReader.isVisible(n.id())).toList();
            return lastSuccessful.withNodes(stillVisible).asStale();
        }
        Map<String, NodeStatus> previous = byId(lastSuccessful.nodes());
        List<NodeStatus> current = nodes.stream()
                .map(node -> previous.containsKey(node.id()) ? node.asMeasuredIn(previous.get(node.id())) : node)
                .toList();
        return lastSuccessful.withNodes(current).asStale();
    }

    private List<NodeStatus> keepLastKnown(List<NodeStatus> nodes) {
        Map<String, NodeStatus> previous = byId(lastNodes);
        return nodes.stream().map(node -> node.keepingLastKnown(previous.get(node.id()))).toList();
    }

    private static Map<String, NodeStatus> byId(List<NodeStatus> nodes) {
        return nodes.stream().collect(Collectors.toMap(NodeStatus::id, Function.identity(), (first, second) -> first));
    }

    /** Waits until the shared deadline. Empty means the source failed; the reason is logged. */
    private <T> Optional<T> await(Future<T> future, long deadlineNanos, String source) {
        if (future == null) {
            return Optional.empty(); // a disabled source
        }
        try {
            long remaining = Math.max(0, deadlineNanos - System.nanoTime());
            return Optional.ofNullable(future.get(remaining, TimeUnit.NANOSECONDS));
        } catch (TimeoutException e) {
            future.cancel(true);
            log.log(Level.WARNING, "{0} did not answer within {1}", source, fetchTimeout);
        } catch (ExecutionException e) {
            Throwable cause = e.getCause();
            if (cause instanceof Error error) {
                throw error;
            }
            if (cause instanceof SourceUnavailableException) {
                log.log(Level.DEBUG, "{0} unavailable: {1}", source, cause.getMessage());
            } else {
                log.log(Level.ERROR, "Unexpected error while reading " + source, cause);
            }
        } catch (InterruptedException e) {
            future.cancel(true);
            Thread.currentThread().interrupt();
        }
        return Optional.empty();
    }
}
