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

class HomelabSummaryServiceFallbackTest {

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
    void failureAfterSuccessReturnsStalePreviousData() {
        // Call once to get a successful result
        HomelabSummary first = service.getSummary();
        
        // Advance time by 31 seconds
        clock.advance(Duration.ofSeconds(31));
        
        // Set both failures
        sensors.failure = new SourceUnavailableException("down", null);
        cluster.failure = new SourceUnavailableException("down", null);
        
        // Call again - should return stale version
        HomelabSummary result = service.getSummary();
        
        assertThat(result.status()).isEqualTo(HomelabStatus.OFFLINE);
        assertThat(result.stale()).isTrue();
        assertThat(result.fetchedAt()).isEqualTo(START);
        assertThat(result.sensors()).containsExactlyElementsOf(first.sensors());
        assertThat(result.cluster()).isEqualTo(first.cluster());
    }

    @Test
    void staleResultIsCachedFor30Seconds() {
        // Call once to get a successful result
        HomelabSummary first = service.getSummary();
        
        // Advance time by 31 seconds
        clock.advance(Duration.ofSeconds(31));
        
        // Set both failures
        sensors.failure = new SourceUnavailableException("down", null);
        cluster.failure = new SourceUnavailableException("down", null);
        
        // Call again - should return stale version
        HomelabSummary result = service.getSummary();
        
        // Advance time by 10 seconds but still within cache TTL (30s)
        clock.advance(Duration.ofSeconds(10));
        
        // Call again - should still return the same stale result
        HomelabSummary result2 = service.getSummary();
        
        assertThat(result2).isSameAs(result);
        assertThat(sensors.calls).isEqualTo(2); // Should not have called sensors again
    }

    @Test
    void recoveredSourcesGiveFreshOnline() {
        // Call once to get a successful result
        HomelabSummary first = service.getSummary();
        
        // Advance time by 31 seconds
        clock.advance(Duration.ofSeconds(31));
        
        // Set both failures
        sensors.failure = new SourceUnavailableException("down", null);
        cluster.failure = new SourceUnavailableException("down", null);
        
        // Call again - should return stale version
        HomelabSummary result = service.getSummary();
        
        // Clear failures (sources recovered)
        sensors.failure = null;
        cluster.failure = null;
        
        // Advance time by 31 seconds to force a new read
        clock.advance(Duration.ofSeconds(31));
        
        // Call again - should return fresh ONLINE result
        HomelabSummary result2 = service.getSummary();
        
        assertThat(result2.status()).isEqualTo(HomelabStatus.ONLINE);
        assertThat(result2.stale()).isFalse();
        assertThat(result2.fetchedAt()).isEqualTo(clock.instant());
    }

    @Test
    void degradedSummaryCountsAsEarlierSuccess() {
        // Set cluster failure to get DEGRADED status
        cluster.failure = new SourceUnavailableException("down", null);
        
        // Call once - should return DEGRADED
        HomelabSummary first = service.getSummary();
        
        // Advance time by 31 seconds
        clock.advance(Duration.ofSeconds(31));
        
        // Set sensors failure too (both fail now)
        sensors.failure = new SourceUnavailableException("down", null);
        
        // Call again - should return stale version with same sensors as before
        HomelabSummary result = service.getSummary();
        
        assertThat(result.stale()).isTrue();
        assertThat(result.sensors()).containsExactlyElementsOf(sensors.readings);
    }
}
