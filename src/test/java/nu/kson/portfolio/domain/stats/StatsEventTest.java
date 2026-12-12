package nu.kson.portfolio.domain.stats;

import nu.kson.portfolio.domain.DomainValidationException;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class StatsEventTest {

    private static final ClientInfo CLIENT = new ClientInfo("Linux", "Firefox", "desktop", false);
    private static final LocalDate DAY = LocalDate.of(2026, 12, 12);
    private static final Instant AT = Instant.parse("2026-12-12T10:00:00Z");

    private static StatsEvent event(String hash) {
        return new StatsEvent(EventType.CLICK, EventTarget.of("contact:github"), hash, CLIENT, DAY, AT);
    }

    @Test
    void acceptsA64CharacterLowercaseHexHash() {
        assertThatCode(() -> event("ab".repeat(32))).doesNotThrowAnyException();
    }

    @Test
    void rejectsAnythingElseAsHash() {
        assertThatThrownBy(() -> event(null)).isInstanceOf(DomainValidationException.class);
        assertThatThrownBy(() -> event("ab")).isInstanceOf(DomainValidationException.class);
        assertThatThrownBy(() -> event("AB".repeat(32))).isInstanceOf(DomainValidationException.class);
        assertThatThrownBy(() -> event("192.168.0.1")).isInstanceOf(DomainValidationException.class);
    }

    @Test
    void rejectsMissingFields() {
        assertThatThrownBy(() -> new StatsEvent(null, EventTarget.SITE, "ab".repeat(32), CLIENT, DAY, AT))
                .isInstanceOf(DomainValidationException.class);
        assertThatThrownBy(() -> new StatsEvent(EventType.VISIT, EventTarget.SITE, "ab".repeat(32), CLIENT, null, AT))
                .isInstanceOf(DomainValidationException.class);
    }
}
