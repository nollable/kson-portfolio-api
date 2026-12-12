package nu.kson.portfolio.domain.cv;

import nu.kson.portfolio.domain.DomainValidationException;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CvTest {

    static final byte[] PDF = "%PDF-1.7\n...".getBytes(StandardCharsets.US_ASCII);

    @Test
    void acceptsAPdf() {
        assertThat(new Cv(PDF, Instant.EPOCH).content()).isEqualTo(PDF);
    }

    @Test
    void rejectsAnythingElse() {
        assertThatThrownBy(() -> new Cv("<html>".getBytes(StandardCharsets.UTF_8), Instant.EPOCH))
                .isInstanceOf(DomainValidationException.class)
                .hasMessage("Only PDF files are allowed")
                .extracting("field").isEqualTo("file");
        assertThatThrownBy(() -> new Cv(new byte[0], Instant.EPOCH)).hasMessage("The file is empty");
        assertThat(Cv.looksLikePdf("%PD".getBytes(StandardCharsets.US_ASCII))).isFalse();
        assertThat(Cv.looksLikePdf(null)).isFalse();
    }
}
