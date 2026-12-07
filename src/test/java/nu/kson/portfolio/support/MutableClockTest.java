package nu.kson.portfolio.support;

import nu.kson.portfolio.application.homelab.port.out.SourceUnavailableException;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

class MutableClockTest {

    private static final Instant START = Instant.parse("2026-01-01T10:00:00Z");

    @Test
    void instantReturnsTheStartInstant() {
        assertThat(new MutableClock(START).instant()).isEqualTo(START);
    }

    @Test
    void advanceMovesTheInstantForward() {
        MutableClock clock = new MutableClock(START);
        clock.advance(Duration.ofSeconds(30));
        assertThat(clock.instant()).isEqualTo(START.plusSeconds(30));
    }

    @Test
    void setReplacesTheInstant() {
        MutableClock clock = new MutableClock(START);
        Instant newInstant = Instant.parse("2027-05-05T12:00:00Z");
        clock.set(newInstant);
        assertThat(clock.instant()).isEqualTo(newInstant);
    }

    @Test
    void sourceUnavailableExceptionKeepsMessageAndCause() {
        Exception cause = new RuntimeException("cause");
        SourceUnavailableException exception = new SourceUnavailableException("down", cause);
        assertThat(exception.getMessage()).isEqualTo("down");
        assertThat(exception.getCause()).isSameAs(cause);
    }
}
