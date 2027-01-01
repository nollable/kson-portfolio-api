package nu.kson.portfolio.adapter.out.glances;

import nu.kson.portfolio.application.homelab.port.out.MachineTester;
import nu.kson.portfolio.domain.homelab.AllowedNetworks;
import nu.kson.portfolio.domain.homelab.MachineAddress;
import nu.kson.portfolio.domain.homelab.MachineTestResult;
import nu.kson.portfolio.domain.homelab.MachineTestResult.Answered;
import nu.kson.portfolio.domain.homelab.MachineTestResult.Disk;
import nu.kson.portfolio.domain.homelab.MachineTestResult.Failed;
import nu.kson.portfolio.domain.homelab.MachineTestResult.Sensor;
import nu.kson.portfolio.domain.homelab.NodeMetrics;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.stream.Stream;

/**
 * Tests an address from the form in admin. It asks for the same things as {@link GlancesNodeReader}, so a machine that
 * passes can be read later. What went wrong is only logged: admin gets one of the fixed errors.
 */
@Component
public class GlancesMachineTester implements MachineTester {

    private static final Logger log = LoggerFactory.getLogger(GlancesMachineTester.class);

    private final GlancesClient glances;

    public GlancesMachineTester(AllowedNetworks networks, GlancesProperties properties) {
        this.glances = new GlancesClient(networks, properties.timeout());
    }

    @Override
    public MachineTestResult test(MachineAddress address) {
        try {
            return read(address);
        } catch (GlancesUnreachableException e) {
            log.debug("The tested machine is unreachable: {}", e.getMessage());
            return Failed.UNREACHABLE;
        } catch (GlancesException | IllegalArgumentException e) {
            log.debug("The tested machine is not Glances 4: {}", e.getMessage());
            return hasAnotherVersion(address) ? Failed.WRONG_VERSION : Failed.NOT_GLANCES;
        }
    }

    private Answered read(MachineAddress address) {
        GlancesQuicklook quicklook = glances.read(address, "/api/4/quicklook", GlancesQuicklook.class);
        GlancesLoad load = glances.read(address, "/api/4/load", GlancesLoad.class);
        GlancesDisk[] disks = glances.read(address, "/api/4/fs", GlancesDisk[].class);
        String uptime = glances.readText(address, "/api/4/uptime");
        GlancesSensor[] sensors = glances.readOptional(address, "/api/4/sensors", GlancesSensor[].class);
        GlancesContainer[] containers = glances.readOptional(address, "/api/4/containers", GlancesContainer[].class);

        NodeMetrics metrics = new NodeMetrics(GlancesMapper.clampPercent(quicklook.cpu()),
                GlancesMapper.clampPercent(quicklook.mem()), null, null, Math.max(0, load.min1()),
                GlancesUptimeParser.parse(uptime), GlancesMapper.runningContainers(containers));
        return new Answered(metrics, toDisks(disks), sensors == null ? List.of() : toSensors(sensors));
    }

    private static List<Disk> toDisks(GlancesDisk[] disks) {
        return Stream.of(disks)
                .filter(disk -> disk != null && disk.mnt_point() != null && disk.size() != null)
                .map(disk -> new Disk(disk.mnt_point(), disk.size(), GlancesMapper.clampPercent(disk.percent())))
                .toList();
    }

    /** Glances lists fans and batteries too. Only what is measured in degrees Celsius can be the temperature. */
    private static List<Sensor> toSensors(GlancesSensor[] sensors) {
        return Stream.of(sensors)
                .filter(sensor -> sensor != null && sensor.label() != null && "C".equals(sensor.unit()))
                .filter(sensor -> sensor.value() != null && Double.isFinite(sensor.value()))
                .map(sensor -> new Sensor(sensor.label(), sensor.value()))
                .toList();
    }

    /** Version 5 tells its version at /status, also when it needs a password. Version 3 is version 4 at another path. */
    private boolean hasAnotherVersion(MachineAddress address) {
        GlancesServerStatus status = glances.readOptional(address, "/status", GlancesServerStatus.class);
        if (status != null && status.glances_version() != null) {
            return true;
        }
        return glances.readOptional(address, "/api/3/quicklook", GlancesQuicklook.class) != null;
    }
}
