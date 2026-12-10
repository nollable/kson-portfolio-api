package nu.kson.portfolio.application.homelab;

import nu.kson.portfolio.application.homelab.port.out.SourceUnavailableException;
import nu.kson.portfolio.domain.homelab.HomelabStatus;
import nu.kson.portfolio.domain.homelab.HomelabSummary;
import nu.kson.portfolio.support.FakeClusterReader;
import nu.kson.portfolio.support.FakeNodeReader;
import nu.kson.portfolio.support.FakeSensorReader;
import nu.kson.portfolio.support.MutableClock;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

class HomelabSummaryServiceFallbackTest {

    private static final Instant START = Instant.parse("2026-01-01T10:00:00Z");

    private FakeSensorReader sensors;
    private FakeClusterReader cluster;
    private FakeNodeReader nodes;
    private MutableClock clock;
    private HomelabSummaryService service;

    @BeforeEach
    void setUp() {
        sensors = new FakeSensorReader();
        cluster = new FakeClusterReader();
        nodes = new FakeNodeReader();
        clock = new MutableClock(START);
        service = new HomelabSummaryService(sensors, cluster, nodes, clock, Duration.ofSeconds(30));
    }

    @Test
    void failureAfterSuccessReturnsStalePreviousData() {
        // Call once to get a successful result
        HomelabSummary first = service.getSummary();
        
        // Advance time by 31 seconds
        clock.advance(Duration.ofSeconds(31));
        
        // Set all failures
        sensors.failure = new SourceUnavailableException("down", null);
        cluster.failure = new SourceUnavailableException("down", null);
        nodes.failure = new SourceUnavailableException("down", null);
        
        // Call again - should return stale version
        HomelabSummary result = service.getSummary();
        
        assertThat(result.status()).isEqualTo(HomelabStatus.OFFLINE);
        assertThat(result.stale()).isTrue();
        assertThat(result.fetchedAt()).isEqualTo(START);
        assertThat(result.sensors()).containsExactlyElementsOf(first.sensors());
        assertThat(result.cluster()).isEqualTo(first.cluster());
        assertThat(result.nodes()).containsExactlyElementsOf(first.nodes());
    }

    @Test
    void staleResultIsCachedFor30Seconds() {
        // Call once to get a successful result
        HomelabSummary first = service.getSummary();
        
        // Advance time by 31 seconds
        clock.advance(Duration.ofSeconds(31));
        
        // Set all failures
        sensors.failure = new SourceUnavailableException("down", null);
        cluster.failure = new SourceUnavailableException("down", null);
        nodes.failure = new SourceUnavailableException("down", null);
        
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
        
        // Set all failures
        sensors.failure = new SourceUnavailableException("down", null);
        cluster.failure = new SourceUnavailableException("down", null);
        nodes.failure = new SourceUnavailableException("down", null);
        
        // Call again - should return stale version
        HomelabSummary result = service.getSummary();
        
        // Clear failures (sources recovered)
        sensors.failure = null;
        cluster.failure = null;
        nodes.failure = null;
        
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
        
        // Set sensors and nodes failure too (all fail now)
        sensors.failure = new SourceUnavailableException("down", null);
        nodes.failure = new SourceUnavailableException("down", null);
        
        // Call again - should return stale version with same sensors as before
        HomelabSummary result = service.getSummary();
        
        assertThat(result.stale()).isTrue();
        assertThat(result.sensors()).containsExactlyElementsOf(sensors.readings);
    }
}
