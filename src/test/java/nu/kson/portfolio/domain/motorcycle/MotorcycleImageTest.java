package nu.kson.portfolio.domain.motorcycle;

import nu.kson.portfolio.domain.DomainValidationException;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MotorcycleImageTest {

    private static final UUID ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    private static void assertRejected(String field, int width, int height, String alt, String altEn) {
        assertThatThrownBy(() -> new MotorcycleImage(ID, "/a.webp", width, height, alt, altEn, false))
                .isInstanceOf(DomainValidationException.class).extracting("field").isEqualTo(field);
    }

    @Test
    void missingAltTextBecomesEmpty() {
        assertThat(new MotorcycleImage(ID, "/a.webp", 1, 1, null, null, false).alt()).isEmpty();
    }

    @Test
    void aHiddenImageCannotBeTheCover() {
        assertThatThrownBy(() -> new MotorcycleImage(ID, "/a.webp", 1, 1, "", "", true, ImageVisibility.HIDDEN))
                .isInstanceOf(DomainValidationException.class).extracting("field").isEqualTo("cover");
    }

    @Test
    void rejectsZeroWidth() {
        assertRejected("width", 0, 1, "", "");
    }

    @Test
    void rejectsZeroHeight() {
        assertRejected("height", 1, 0, "", "");
    }

    @Test
    void rejectsAltTextOver200Characters() {
        assertRejected("alt", 1, 1, "x".repeat(201), "");
    }

    @Test
    void rejectsEnglishAltTextOver200Characters() {
        assertRejected("altEn", 1, 1, "", "x".repeat(201));
    }
}
