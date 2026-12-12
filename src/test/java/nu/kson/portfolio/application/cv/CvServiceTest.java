package nu.kson.portfolio.application.cv;

import nu.kson.portfolio.application.cv.port.out.CvStore;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.cv.Cv;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CvServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-12T20:00:00Z");
    private static final byte[] PDF = "%PDF-1.7 cv".getBytes(StandardCharsets.US_ASCII);

    /** Keeps the CV in memory. */
    private static final class InMemoryCvStore implements CvStore {
        Cv saved;

        public void save(Cv cv) { saved = cv; }
        public Optional<Cv> load() { return Optional.ofNullable(saved); }
        public Optional<Instant> updatedAt() { return load().map(Cv::updatedAt); }
        public void delete() { saved = null; }
    }

    private final InMemoryCvStore store = new InMemoryCvStore();
    private final CvService service = new CvService(store, Clock.fixed(NOW, ZoneOffset.UTC), 100);

    @Test
    void uploadSavesThePdfWithTheTime() {
        assertThat(service.uploadCv(PDF)).isEqualTo(NOW);
        assertThat(service.currentCv().content()).isEqualTo(PDF);
        assertThat(service.cvUpdatedAt()).contains(NOW);
    }

    @Test
    void withoutACvTheDownloadThrows() {
        assertThat(service.cvUpdatedAt()).isEmpty();
        assertThatThrownBy(service::currentCv).isInstanceOf(CvNotFoundException.class);
    }

    @Test
    void rejectsATooBigOrFakeFile() {
        assertThatThrownBy(() -> service.uploadCv(new byte[101])).isInstanceOf(DomainValidationException.class);
        assertThatThrownBy(() -> service.uploadCv("not a pdf".getBytes(StandardCharsets.UTF_8)))
                .isInstanceOf(DomainValidationException.class);
        assertThat(store.saved).isNull();
    }

    @Test
    void deleteRemovesIt() {
        service.uploadCv(PDF);
        service.deleteCv();
        assertThat(service.cvUpdatedAt()).isEmpty();
    }
}
