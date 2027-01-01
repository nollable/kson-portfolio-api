package nu.kson.portfolio.adapter.out.glances;

import nu.kson.portfolio.domain.homelab.Machine;
import nu.kson.portfolio.domain.homelab.MachineKind;
import nu.kson.portfolio.domain.homelab.NodeMetrics;
import nu.kson.portfolio.support.TestMachines;
import org.junit.jupiter.api.Test;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

class GlancesMapperTest {

    private static final Machine NODE = TestMachines.machine("homelab-pi5");

    private static final GlancesQuicklook QUICKLOOK = new GlancesQuicklook(3.5, 40.8);
    private static final GlancesLoad LOAD = new GlancesLoad(0.09);
    private static final GlancesFs[] FS = {
            new GlancesFs("/boot/firmware", 12.0),
            new GlancesFs("/etc/hostname", 13.2)
    };
    private static final GlancesSensor[] SENSORS = {
            new GlancesSensor("fan", 2000.0, "R"),
            new GlancesSensor("cpu_thermal 0", 50.0, "C")
    };
    private static final GlancesContainer[] CONTAINERS = {
            new GlancesContainer("portfolio-api", "running"),
            new GlancesContainer("postgres", "running"),
            new GlancesContainer("old-job", "exited")
    };

    private static NodeMetrics map(GlancesQuicklook quicklook, GlancesFs[] fs, String uptime,
                                   GlancesSensor[] sensors, GlancesContainer[] containers) {
        return GlancesMapper.toMetrics(NODE, quicklook, LOAD, fs, uptime, sensors, containers);
    }

    @Test
    void mapsCpuMemAndLoad() {
        NodeMetrics m = map(QUICKLOOK, FS, "7 days, 17:00:00", SENSORS, CONTAINERS);
        assertThat(m.cpuPercent()).isEqualTo(3.5);
        assertThat(m.memPercent()).isEqualTo(40.8);
        assertThat(m.load1()).isEqualTo(0.09);
    }

    @Test
    void picksTheDiskOfTheConfiguredMountPoint() {
        assertThat(map(QUICKLOOK, FS, null, SENSORS, CONTAINERS).diskPercent()).isEqualTo(13.2);
    }

    @Test
    void missingMountPointGivesNullDisk() {
        GlancesFs[] fs = {new GlancesFs("/data", 50.0)};
        assertThat(map(QUICKLOOK, fs, null, SENSORS, CONTAINERS).diskPercent()).isNull();
    }

    @Test
    void picksTheTemperatureOfTheConfiguredLabel() {
        assertThat(map(QUICKLOOK, FS, null, SENSORS, CONTAINERS).tempC()).isEqualTo(50.0);
    }

    @Test
    void missingSensorLabelGivesNullTemperature() {
        GlancesSensor[] sensors = {new GlancesSensor("fan", 2000.0, "R")};
        assertThat(map(QUICKLOOK, FS, null, sensors, CONTAINERS).tempC()).isNull();
    }

    @Test
    void sensorsNullGivesNullTemperature() {
        assertThat(map(QUICKLOOK, FS, null, null, CONTAINERS).tempC()).isNull();
    }

    @Test
    void countsOnlyRunningContainers() {
        assertThat(map(QUICKLOOK, FS, null, SENSORS, CONTAINERS).containersRunning()).isEqualTo(2);
    }

    @Test
    void runningStatusIsCaseInsensitive() {
        GlancesContainer[] containers = {new GlancesContainer("a", "Running")};
        assertThat(map(QUICKLOOK, FS, null, SENSORS, containers).containersRunning()).isEqualTo(1);
    }

    @Test
    void containersNullGivesNullCount() {
        assertThat(map(QUICKLOOK, FS, null, SENSORS, null).containersRunning()).isNull();
    }

    @Test
    void emptyContainerListGivesZero() {
        assertThat(map(QUICKLOOK, FS, null, SENSORS, new GlancesContainer[0]).containersRunning()).isEqualTo(0);
    }

    @Test
    void parsesUptime() {
        assertThat(map(QUICKLOOK, FS, "\"7 days, 17:00:00\"", SENSORS, CONTAINERS).uptime())
                .isEqualTo(Duration.ofDays(7).plusHours(17));
    }

    @Test
    void clampsPercentagesTo0And100() {
        NodeMetrics m = map(new GlancesQuicklook(100.4, -0.2), new GlancesFs[]{new GlancesFs("/etc/hostname", 101.0)},
                null, SENSORS, CONTAINERS);
        assertThat(m.cpuPercent()).isEqualTo(100.0);
        assertThat(m.memPercent()).isEqualTo(0.0);
        assertThat(m.diskPercent()).isEqualTo(100.0);
    }

    @Test
    void negativeLoadBecomesZero() {
        NodeMetrics m = GlancesMapper.toMetrics(NODE, QUICKLOOK, new GlancesLoad(-1), FS, null, SENSORS, CONTAINERS);
        assertThat(m.load1()).isEqualTo(0.0);
    }

    @Test
    void nodeWithoutMountPointAndSensorLabelGivesNullDiskAndTemperature() {
        Machine node = new Machine("rpi-extra", "RPi extra", "", null, MachineKind.PI, NODE.address(), null, null,
                false, true, true, 65, 0, 0);

        NodeMetrics m = GlancesMapper.toMetrics(node, QUICKLOOK, LOAD, FS, null, SENSORS, CONTAINERS);

        assertThat(m.diskPercent()).isNull();
        assertThat(m.tempC()).isNull();
    }

    @Test
    void anEmptyPlaceAmongTheDisksIsSkipped() {
        assertThat(map(QUICKLOOK, new GlancesFs[]{null, FS[1]}, null, SENSORS, CONTAINERS).diskPercent()).isEqualTo(13.2);
    }

    @Test
    void anEmptyPlaceAmongTheSensorsIsSkipped() {
        assertThat(map(QUICKLOOK, FS, null, new GlancesSensor[]{null, SENSORS[1]}, CONTAINERS).tempC()).isEqualTo(50.0);
    }
}
