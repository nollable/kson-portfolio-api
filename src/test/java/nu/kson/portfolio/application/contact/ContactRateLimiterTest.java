package nu.kson.portfolio.application.contact;

import nu.kson.portfolio.support.MutableClock;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ContactRateLimiterTest {

    private static final String IP = "203.0.113.7";

    private final MutableClock clock = new MutableClock(Instant.parse("2026-12-13T10:00:00Z"));
    private final ContactRateLimiter limiter = new ContactRateLimiter(3, Duration.ofHours(1), clock);

    @Test
    void allowsUpToTheLimit() {
        assertThat(limiter.tryAcquire(IP)).isEmpty();
        assertThat(limiter.tryAcquire(IP)).isEmpty();
        assertThat(limiter.tryAcquire(IP)).isEmpty();
    }

    @Test
    void blocksTheAttemptAfterTheLimitAndSaysWhenToRetry() {
        limiter.tryAcquire(IP);
        clock.advance(Duration.ofMinutes(10));
        limiter.tryAcquire(IP);
        limiter.tryAcquire(IP);
        assertThat(limiter.tryAcquire(IP)).contains(Duration.ofMinutes(50));
    }

    @Test
    void aBlockedAttemptIsNotCounted() {
        limiter.tryAcquire(IP);
        limiter.tryAcquire(IP);
        limiter.tryAcquire(IP);
        limiter.tryAcquire(IP);
        limiter.tryAcquire(IP);
        clock.advance(Duration.ofHours(1));
        assertThat(limiter.tryAcquire(IP)).isEmpty();
    }

    @Test
    void theWindowSlides() {
        limiter.tryAcquire(IP);
        clock.advance(Duration.ofMinutes(30));
        limiter.tryAcquire(IP);
        limiter.tryAcquire(IP);
        clock.advance(Duration.ofMinutes(30));
        assertThat(limiter.tryAcquire(IP)).isEmpty();
        assertThat(limiter.tryAcquire(IP)).isPresent();
    }

    @Test
    void differentIpsHaveTheirOwnLimit() {
        limiter.tryAcquire(IP);
        limiter.tryAcquire(IP);
        limiter.tryAcquire(IP);
        assertThat(limiter.tryAcquire("198.51.100.1")).isEmpty();
    }

    @Test
    void expiredIpsAreForgotten() {
        limiter.tryAcquire("198.51.100.1");
        limiter.tryAcquire("198.51.100.2");
        clock.advance(Duration.ofHours(2));
        limiter.tryAcquire(IP);
        assertThat(limiter.trackedKeys()).isEqualTo(1);
    }

    @Test
    void rejectsAZeroLimit() {
        assertThatThrownBy(() -> new ContactRateLimiter(0, Duration.ofHours(1), clock))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
