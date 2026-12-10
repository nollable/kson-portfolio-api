package nu.kson.portfolio.application.homelab;

import nu.kson.portfolio.application.homelab.port.in.GetHomelabSummaryUseCase;
import nu.kson.portfolio.application.homelab.port.out.ClusterStatusReader;
import nu.kson.portfolio.application.homelab.port.out.SensorReader;
import nu.kson.portfolio.application.homelab.port.out.SourceUnavailableException;
import nu.kson.portfolio.domain.homelab.ClusterStatus;
import nu.kson.portfolio.domain.homelab.HomelabStatus;
import nu.kson.portfolio.domain.homelab.HomelabSummary;
import nu.kson.portfolio.domain.homelab.SensorReading;

import java.lang.System.Logger.Level;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.concurrent.locks.ReentrantLock;

/**
 * Builds the homelab summary from Home Assistant and Prometheus, with a short cache.
 *
 * <ul>
 *   <li>Both sources are read in parallel on virtual threads, with one shared time limit.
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
public class HomelabSummaryService implements GetHomelabSummaryUseCase, AutoCloseable {

    static final Duration DEFAULT_FETCH_TIMEOUT = Duration.ofSeconds(5);

    private record Snapshot(HomelabSummary summary, Instant cachedAt) {
    }

    private final SensorReader sensorReader;
    private final ClusterStatusReader clusterReader;
    private final Clock clock;
    private final Duration cacheTtl;
    private final Duration fetchTimeout;
    private final System.Logger log;

    private final ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor();
    private final ReentrantLock refreshLock = new ReentrantLock();

    private volatile Snapshot snapshot;
    private HomelabSummary lastSuccessful; // guarded by refreshLock

    public HomelabSummaryService(SensorReader sensorReader, ClusterStatusReader clusterReader,
                                 Clock clock, Duration cacheTtl) {
        this(sensorReader, clusterReader, clock, cacheTtl, DEFAULT_FETCH_TIMEOUT);
    }

    public HomelabSummaryService(SensorReader sensorReader, ClusterStatusReader clusterReader,
                                 Clock clock, Duration cacheTtl, Duration fetchTimeout) {
        this(sensorReader, clusterReader, clock, cacheTtl, fetchTimeout,
                System.getLogger(HomelabSummaryService.class.getName()));
    }

    HomelabSummaryService(SensorReader sensorReader, ClusterStatusReader clusterReader,
                          Clock clock, Duration cacheTtl, Duration fetchTimeout, System.Logger log) {
        this.sensorReader = sensorReader;
        this.clusterReader = clusterReader;
        this.clock = clock;
        this.cacheTtl = cacheTtl;
        this.fetchTimeout = fetchTimeout;
        this.log = log;
    }

    @Override
    public HomelabSummary getSummary() {
        Snapshot current = snapshot;
        if (isFresh(current)) {
            return current.summary();
        }
        if (current != null) {
            if (!refreshLock.tryLock()) {
                return current.summary(); // another thread is refreshing
            }
        } else {
            refreshLock.lock(); // nothing to serve yet: wait for the first fetch
        }
        try {
            current = snapshot;
            if (isFresh(current)) {
                return current.summary(); // refreshed while we waited for the lock
            }
            Instant now = clock.instant();
            HomelabSummary result = fetch(now);
            snapshot = new Snapshot(result, now);
            return result;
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

    private HomelabSummary fetch(Instant now) {
        long deadline = System.nanoTime() + fetchTimeout.toNanos();
        Future<List<SensorReading>> sensorsFuture = executor.submit(sensorReader::readSensors);
        Future<ClusterStatus> clusterFuture = executor.submit(clusterReader::readClusterStatus);

        Optional<List<SensorReading>> sensors = await(sensorsFuture, deadline, "Home Assistant");
        Optional<ClusterStatus> cluster = await(clusterFuture, deadline, "Prometheus");

        if (sensors.isEmpty() && cluster.isEmpty()) {
            return lastSuccessful != null ? lastSuccessful.asStale() : HomelabSummary.offline(now);
        }
        HomelabStatus status = sensors.isPresent() && cluster.isPresent()
                ? HomelabStatus.ONLINE
                : HomelabStatus.DEGRADED;
        HomelabSummary result = new HomelabSummary(status, sensors.orElse(List.of()), cluster.orElse(null), List.of(), now, false);
        lastSuccessful = result;
        return result;
    }

    /** Waits until the shared deadline. Empty means the source failed; the reason is logged. */
    private <T> Optional<T> await(Future<T> future, long deadlineNanos, String source) {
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
