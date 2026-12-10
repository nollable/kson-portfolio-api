package nu.kson.portfolio.application.homelab;

import nu.kson.portfolio.application.homelab.port.out.ClusterStatusReader;
import nu.kson.portfolio.application.homelab.port.out.SensorReader;
import nu.kson.portfolio.application.homelab.port.out.SourceUnavailableException;
import nu.kson.portfolio.domain.homelab.ClusterStatus;
import nu.kson.portfolio.domain.homelab.HomelabStatus;
import nu.kson.portfolio.domain.homelab.HomelabSummary;
import nu.kson.portfolio.domain.homelab.SensorReading;
import nu.kson.portfolio.support.FakeNodeReader;
import nu.kson.portfolio.support.MutableClock;
import nu.kson.portfolio.support.RecordingLogger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertTimeoutPreemptively;

/** Time limit, parallel reads and "one refresher, others get the cache". Uses real threads. */
class HomelabSummaryServiceConcurrencyTest {

    private static final Instant START = Instant.parse("2026-01-01T10:00:00Z");
    private static final Duration TTL = Duration.ofSeconds(30);
    private static final List<SensorReading> READINGS =
            List.of(new SensorReading("sensor.office_temperature", "Kontor", "21.5", "C"));
    private static final ClusterStatus CLUSTER = new ClusterStatus(2, 2, 17, 23.4);

    private final MutableClock clock = new MutableClock(START);
    private final RecordingLogger log = new RecordingLogger();
    private final CountDownLatch release = new CountDownLatch(1);
    private HomelabSummaryService service;

    @AfterEach
    void tearDown() {
        release.countDown(); // never leave a reader blocked
        if (service != null) {
            service.close();
        }
    }

    @Test
    void slowSourceCountsAsFailedWhenTheTimeLimitIsReached() {
        SensorReader hangingSensors = () -> {
            awaitQuietly(release, 10);
            return READINGS;
        };
        service = new HomelabSummaryService(hangingSensors, () -> CLUSTER, new FakeNodeReader(), clock, TTL, Duration.ofMillis(200), log);

        HomelabSummary result = assertTimeoutPreemptively(Duration.ofSeconds(2), service::getSummary);

        assertThat(result.status()).isEqualTo(HomelabStatus.DEGRADED);
        assertThat(result.sensors()).isEmpty();
        assertThat(result.cluster()).isEqualTo(CLUSTER);
        assertThat(log.at(System.Logger.Level.WARNING)).hasSize(1);
    }

    @Test
    void sourcesAreReadInParallel() {
        // Each reader only succeeds if the other one has started too.
        // Read one after the other, the first would give up after one second.
        CountDownLatch bothStarted = new CountDownLatch(2);
        SensorReader sensors = () -> {
            meet(bothStarted);
            return READINGS;
        };
        ClusterStatusReader cluster = () -> {
            meet(bothStarted);
            return CLUSTER;
        };
        service = new HomelabSummaryService(sensors, cluster, new FakeNodeReader(), clock, TTL, Duration.ofSeconds(3), log);

        HomelabSummary result = service.getSummary();

        assertThat(result.status()).isEqualTo(HomelabStatus.ONLINE);
    }

    @Test
    void otherCallersGetTheCachedSummaryWhileOneThreadRefreshes() throws Exception {
        CountDownLatch refreshStarted = new CountDownLatch(1);
        boolean[] block = {false};
        SensorReader sensors = () -> {
            if (block[0]) {
                refreshStarted.countDown();
                awaitQuietly(release, 10);
            }
            return READINGS;
        };
        service = new HomelabSummaryService(sensors, () -> CLUSTER, new FakeNodeReader(), clock, TTL, Duration.ofSeconds(5), log);
        HomelabSummary first = service.getSummary();

        clock.advance(TTL.plusSeconds(1));
        block[0] = true;
        CompletableFuture<HomelabSummary> refresher = CompletableFuture.supplyAsync(service::getSummary);
        assertThat(refreshStarted.await(2, TimeUnit.SECONDS)).isTrue();

        HomelabSummary whileRefreshing = assertTimeoutPreemptively(Duration.ofSeconds(1), service::getSummary);
        assertThat(whileRefreshing).isSameAs(first);

        release.countDown();
        HomelabSummary refreshed = refresher.get(2, TimeUnit.SECONDS);
        assertThat(refreshed.fetchedAt()).isEqualTo(clock.instant());
        assertThat(service.getSummary()).isSameAs(refreshed);
    }

    private static void meet(CountDownLatch latch) {
        latch.countDown();
        try {
            if (!latch.await(1, TimeUnit.SECONDS)) {
                throw new SourceUnavailableException("the other source never started", null);
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new SourceUnavailableException("interrupted", e);
        }
    }

    private static void awaitQuietly(CountDownLatch latch, int seconds) {
        try {
            latch.await(seconds, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
