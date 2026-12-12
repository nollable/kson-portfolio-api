package nu.kson.portfolio.domain.stats;

import nu.kson.portfolio.domain.DomainValidationException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class EventTargetTest {

    @ParameterizedTest
    @ValueSource(strings = {"site", "contact:linkedin", "project:kson-rental:repo", "hero:github", "a1"})
    void acceptsValidTargets(String value) {
        assertThat(EventTarget.of(value).value()).isEqualTo(value);
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {" ", "Contact:linkedin", "contact::linkedin", ":contact", "contact:", "contact linkedin",
            "contact/linkedin", "<script>", "contact_linkedin"})
    void rejectsMalformedTargets(String value) {
        assertThatThrownBy(() -> EventTarget.of(value))
                .isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "target");
    }

    @Test
    void rejectsTooLongTargets() {
        assertThat(EventTarget.of("a".repeat(80)).value()).hasSize(80);
        assertThatThrownBy(() -> EventTarget.of("a".repeat(81))).isInstanceOf(DomainValidationException.class);
    }
}
