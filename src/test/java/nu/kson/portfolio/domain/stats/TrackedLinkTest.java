package nu.kson.portfolio.domain.stats;

import nu.kson.portfolio.domain.DomainValidationException;
import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TrackedLinkTest {

    private static final Instant NOW = Instant.parse("2026-12-13T12:00:00Z");

    @Test
    void trimsNotesAndTreatsBlankAsMissing() {
        TrackedLink link = new TrackedLink("seb-ai", "  SEB ", " ", null, NOW);
        assertThat(link.company()).isEqualTo("SEB");
        assertThat(link.role()).isNull();
        assertThat(link.name()).isEqualTo("SEB");
        assertThat(new TrackedLink("seb-ai", null, null, null, NOW).name()).isEqualTo("seb-ai");
    }

    @Test
    void rejectsBadCodesAndLongNotes() {
        assertThatThrownBy(() -> new TrackedLink("SEB AI", "SEB", null, null, NOW))
                .isInstanceOf(DomainValidationException.class).hasFieldOrPropertyWithValue("field", "code");
        assertThatThrownBy(() -> new TrackedLink("seb", "x".repeat(101), null, null, NOW))
                .isInstanceOf(DomainValidationException.class).hasFieldOrPropertyWithValue("field", "company");
    }
}
