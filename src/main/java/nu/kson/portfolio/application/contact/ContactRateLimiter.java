package nu.kson.portfolio.application.contact;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

/**
 * A sliding window per key (the client IP): at most maxPerWindow attempts within window.
 * Kept in memory only, so a restart forgets it, and no IP is ever written anywhere.
 * Keys whose attempts have all expired are swept once per window, so the map cannot grow without end.
 */
public class ContactRateLimiter {

    private final int maxPerWindow;
    private final Duration window;
    private final Clock clock;
    private final Map<String, Deque<Instant>> attempts = new HashMap<>(); // guarded by this
    private Instant lastSweep;                                            // guarded by this

    public ContactRateLimiter(int maxPerWindow, Duration window, Clock clock) {
        if (maxPerWindow < 1) {
            throw new IllegalArgumentException("maxPerWindow must be at least 1");
        }
        if (window == null || window.isZero() || window.isNegative()) {
            throw new IllegalArgumentException("window must be positive");
        }
        this.maxPerWindow = maxPerWindow;
        this.window = window;
        this.clock = clock;
        this.lastSweep = clock.instant();
    }

    /**
     * Counts an attempt for the key if it is allowed.
     *
     * @return empty when allowed, otherwise how long until the next attempt is allowed (nothing is counted then)
     */
    public synchronized Optional<Duration> tryAcquire(String key) {
        Instant now = clock.instant();
        Instant cutoff = now.minus(window);
        sweepIfDue(now, cutoff);
        Deque<Instant> times = attempts.computeIfAbsent(key == null ? "" : key, k -> new ArrayDeque<>());
        dropExpired(times, cutoff);
        if (times.size() >= maxPerWindow) {
            return Optional.of(Duration.between(now, times.peekFirst().plus(window)));
        }
        times.addLast(now);
        return Optional.empty();
    }

    private void sweepIfDue(Instant now, Instant cutoff) {
        if (now.isBefore(lastSweep.plus(window))) {
            return;
        }
        attempts.values().forEach(times -> dropExpired(times, cutoff));
        attempts.values().removeIf(Deque::isEmpty);
        lastSweep = now;
    }

    private static void dropExpired(Deque<Instant> times, Instant cutoff) {
        while (!times.isEmpty() && !times.peekFirst().isAfter(cutoff)) {
            times.pollFirst();
        }
    }

    synchronized int trackedKeys() {
        return attempts.size();
    }
}
