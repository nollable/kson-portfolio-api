package nu.kson.portfolio.application.homelab;

import nu.kson.portfolio.application.homelab.port.out.ClusterStatusReader;
import nu.kson.portfolio.application.homelab.port.out.SensorReader;
import nu.kson.portfolio.application.homelab.port.out.SourceUnavailableException;
import nu.kson.portfolio.domain.homelab.ClusterStatus;
import nu.kson.portfolio.domain.homelab.HomelabStatus;
import nu.kson.portfolio.domain.homelab.HomelabSummary;
import nu.kson.portfolio.domain.homelab.SensorReading;
import nu.kson.portfolio.support.MutableClock;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class HomelabSummaryServiceTest {

    static final class FakeSensorReader implements SensorReader {
        int calls;
        RuntimeException failure;
        List<SensorReading> readings = List.of(new SensorReading("sensor.office_temperature", "Kontor", "21.5", "C"));

        @Override
        public List<SensorReading> readSensors() {
            calls++;
            if (failure != null) {
                throw failure;
            }
            return readings;
        }
    }

    static final class FakeClusterReader implements ClusterStatusReader {
        int calls;
        RuntimeException failure;
        ClusterStatus status = new ClusterStatus(2, 2, 17, 23.4);

        @Override
        public ClusterStatus readClusterStatus() {
            calls++;
            if (failure != null) {
                throw failure;
            }
            return status;
        }
    }

    private static final Instant START = Instant.parse("2026-01-01T10:00:00Z");

    private FakeSensorReader sensors;
    private FakeClusterReader cluster;
    private MutableClock clock;
    private HomelabSummaryService service;

    @BeforeEach
    void setUp() {
        sensors = new FakeSensorReader();
        cluster = new FakeClusterReader();
        clock = new MutableClock(START);
        service = new HomelabSummaryService(sensors, cluster, clock, Duration.ofSeconds(30));
    }

    @Test
    void bothReadersOkGivesOnline() {
        HomelabSummary result = service.getSummary();
        
        assertThat(result.status()).isEqualTo(HomelabStatus.ONLINE);
        assertThat(result.sensors()).containsExactlyElementsOf(sensors.readings);
        assertThat(result.cluster()).isEqualTo(cluster.status);
        assertThat(result.fetchedAt()).isEqualTo(START);
        assertThat(result.stale()).isFalse();
    }

    @Test
    void sensorFailureGivesDegradedWithoutSensors() {
        sensors.failure = new SourceUnavailableException("down", null);
        HomelabSummary result = service.getSummary();
        
        assertThat(result.status()).isEqualTo(HomelabStatus.DEGRADED);
        assertThat(result.sensors()).isEmpty();
        assertThat(result.cluster()).isEqualTo(cluster.status);
    }

    @Test
    void clusterFailureGivesDegradedWithoutCluster() {
        cluster.failure = new SourceUnavailableException("down", null);
        HomelabSummary result = service.getSummary();
        
        assertThat(result.status()).isEqualTo(HomelabStatus.DEGRADED);
        assertThat(result.sensors()).containsExactlyElementsOf(sensors.readings);
        assertThat(result.cluster()).isNull();
    }

    @Test
    void bothFailWithoutEarlierSuccessGivesOffline() {
        sensors.failure = new SourceUnavailableException("down", null);
        cluster.failure = new SourceUnavailableException("down", null);
        HomelabSummary result = service.getSummary();
        
        assertThat(result).isEqualTo(HomelabSummary.offline(START));
    }

    @Test
    void anyRuntimeExceptionCountsAsFailure() {
        sensors.failure = new IllegalStateException("boom");
        HomelabSummary result = service.getSummary();
        
        assertThat(result.status()).isEqualTo(HomelabStatus.DEGRADED);
    }

    @Test
    void callWithin29SecondsReturnsCachedSummary() {
        HomelabSummary first = service.getSummary();
        clock.advance(Duration.ofSeconds(29));
        HomelabSummary second = service.getSummary();
        
        assertThat(second).isSameAs(first);
        assertThat(sensors.calls).isEqualTo(1);
        assertThat(cluster.calls).isEqualTo(1);
    }

    @Test
    void callAfter30SecondsReadsAgain() {
        HomelabSummary first = service.getSummary();
        clock.advance(Duration.ofSeconds(30));
        HomelabSummary second = service.getSummary();
        
        assertThat(sensors.calls).isEqualTo(2);
        assertThat(cluster.calls).isEqualTo(2);
    }

    @Test
    void offlineResultIsAlsoCached() {
        sensors.failure = new SourceUnavailableException("down", null);
        cluster.failure = new SourceUnavailableException("down", null);
        HomelabSummary first = service.getSummary();
        clock.advance(Duration.ofSeconds(10));
        HomelabSummary second = service.getSummary();
        
        assertThat(sensors.calls).isEqualTo(1);
        assertThat(second.status()).isEqualTo(HomelabStatus.OFFLINE);
    }
}
