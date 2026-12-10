package nu.kson.portfolio.application.homelab;

import nu.kson.portfolio.application.homelab.port.out.SourceUnavailableException;
import nu.kson.portfolio.domain.homelab.HomelabStatus;
import nu.kson.portfolio.domain.homelab.HomelabSummary;
import nu.kson.portfolio.support.FakeClusterReader;
import nu.kson.portfolio.support.FakeNodeReader;
import nu.kson.portfolio.support.FakeSensorReader;
import nu.kson.portfolio.support.MutableClock;
import nu.kson.portfolio.support.RecordingLogger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

class HomelabSummaryServiceTest {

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
    void allReadersOkGivesOnline() {
        HomelabSummary result = service.getSummary();
        
        assertThat(result.status()).isEqualTo(HomelabStatus.ONLINE);
        assertThat(result.sensors()).containsExactlyElementsOf(sensors.readings);
        assertThat(result.cluster()).isEqualTo(cluster.status);
        assertThat(result.nodes()).containsExactlyElementsOf(nodes.nodes);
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
    void allFailWithoutEarlierSuccessGivesOffline() {
        sensors.failure = new SourceUnavailableException("down", null);
        cluster.failure = new SourceUnavailableException("down", null);
        nodes.failure = new SourceUnavailableException("down", null);
        HomelabSummary result = service.getSummary();
        
        assertThat(result).isEqualTo(HomelabSummary.offline(START));
    }

    @Test
    void unexpectedExceptionIsLoggedAtErrorAndCountsAsFailure() {
        RecordingLogger log = new RecordingLogger();
        service = new HomelabSummaryService(sensors, cluster, nodes, clock, Duration.ofSeconds(30), Duration.ofSeconds(5), log);
        IllegalStateException bug = new IllegalStateException("boom");
        sensors.failure = bug;

        HomelabSummary result = service.getSummary();

        assertThat(result.status()).isEqualTo(HomelabStatus.DEGRADED);
        assertThat(log.at(System.Logger.Level.ERROR))
                .singleElement()
                .extracting(RecordingLogger.Entry::thrown)
                .isSameAs(bug);
    }

    @Test
    void sourceUnavailableIsExpectedAndNotLoggedAsWarningOrError() {
        RecordingLogger log = new RecordingLogger();
        service = new HomelabSummaryService(sensors, cluster, nodes, clock, Duration.ofSeconds(30), Duration.ofSeconds(5), log);
        sensors.failure = new SourceUnavailableException("down", null);

        HomelabSummary result = service.getSummary();

        assertThat(result.status()).isEqualTo(HomelabStatus.DEGRADED);
        assertThat(log.at(System.Logger.Level.ERROR)).isEmpty();
        assertThat(log.at(System.Logger.Level.WARNING)).isEmpty();
    }

    @Test
    void callWithin29SecondsReturnsCachedSummary() {
        HomelabSummary first = service.getSummary();
        clock.advance(Duration.ofSeconds(29));
        HomelabSummary second = service.getSummary();
        
        assertThat(second).isSameAs(first);
        assertThat(sensors.calls).isEqualTo(1);
        assertThat(cluster.calls).isEqualTo(1);
        assertThat(nodes.calls).isEqualTo(1);
    }

    @Test
    void callAfter30SecondsReadsAgain() {
        HomelabSummary first = service.getSummary();
        clock.advance(Duration.ofSeconds(30));
        HomelabSummary second = service.getSummary();
        
        assertThat(sensors.calls).isEqualTo(2);
        assertThat(cluster.calls).isEqualTo(2);
        assertThat(nodes.calls).isEqualTo(2);
    }

    @Test
    void offlineResultIsAlsoCached() {
        sensors.failure = new SourceUnavailableException("down", null);
        cluster.failure = new SourceUnavailableException("down", null);
        nodes.failure = new SourceUnavailableException("down", null);
        HomelabSummary first = service.getSummary();
        clock.advance(Duration.ofSeconds(10));
        HomelabSummary second = service.getSummary();
        
        assertThat(sensors.calls).isEqualTo(1);
        assertThat(second.status()).isEqualTo(HomelabStatus.OFFLINE);
    }
}
