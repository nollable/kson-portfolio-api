package nu.kson.portfolio.domain.motorcycle;

import nu.kson.portfolio.domain.DomainValidationException;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SpecRowTest {

    private static void assertRejected(String label, String labelEn, String value, String valueEn) {
        assertThatThrownBy(() -> new SpecRow(label, labelEn, value, valueEn))
                .isInstanceOf(DomainValidationException.class).extracting("field").isEqualTo("specs");
    }

    @Test
    void englishIsOptional() {
        assertThat(new SpecRow(" Motor ", null, "549 cc", null)).isEqualTo(new SpecRow("Motor", "", "549 cc", ""));
    }

    @Test
    void rejectsMissingSwedishLabel() {
        assertRejected("", "Engine", "549 cc", "");
    }

    @Test
    void rejectsMissingSwedishValue() {
        assertRejected("Motor", "", " ", "549 cc");
    }

    @Test
    void rejectsLabelOver60Characters() {
        assertRejected("x".repeat(61), "", "549 cc", "");
    }

    @Test
    void rejectsValueOver200Characters() {
        assertRejected("Motor", "", "x".repeat(201), "");
    }
}
