package nu.kson.portfolio.application.cv;

import nu.kson.portfolio.application.cv.port.out.CvStore;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.Language;
import nu.kson.portfolio.domain.cv.Cv;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.EnumMap;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CvServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-12T20:00:00Z");
    private static final byte[] PDF = "%PDF-1.7 cv".getBytes(StandardCharsets.US_ASCII);

    /** Keeps the CV in memory. */
    private static final class InMemoryCvStore implements CvStore {
        final Map<Language, Cv> saved = new EnumMap<>(Language.class);

        public void save(Language l, Cv cv) { saved.put(l, cv); }
        public Optional<Cv> load(Language l) { return Optional.ofNullable(saved.get(l)); }
        public Optional<Instant> updatedAt(Language l) { return load(l).map(Cv::updatedAt); }
        public void delete(Language l) { saved.remove(l); }
    }

    private final InMemoryCvStore store = new InMemoryCvStore();
    private final CvService service = new CvService(store, Clock.fixed(NOW, ZoneOffset.UTC), 100);

    @Test
    void uploadSavesThePdfWithTheTime() {
        assertThat(service.uploadCv(Language.SV, PDF)).isEqualTo(NOW);
        assertThat(service.currentCv(Language.SV).content()).isEqualTo(PDF);
        assertThat(service.cvUpdatedAt(Language.SV)).contains(NOW);
    }

    @Test
    void withoutACvTheDownloadThrows() {
        assertThat(service.cvUpdatedAt(Language.SV)).isEmpty();
        assertThatThrownBy(() -> service.currentCv(Language.SV)).isInstanceOf(CvNotFoundException.class);
    }

    @Test
    void rejectsATooBigOrFakeFile() {
        assertThatThrownBy(() -> service.uploadCv(Language.SV, new byte[101])).isInstanceOf(DomainValidationException.class);
        assertThatThrownBy(() -> service.uploadCv(Language.SV, "not a pdf".getBytes(StandardCharsets.UTF_8)))
                .isInstanceOf(DomainValidationException.class);
        assertThat(store.saved).isEmpty();
    }

    @Test
    void eachLanguageHasItsOwnAndTheOtherOneFillsIn() {
        byte[] english = "%PDF-1.7 en".getBytes(StandardCharsets.US_ASCII);
        service.uploadCv(Language.SV, PDF);
        assertThat(service.currentCv(Language.EN).content()).isEqualTo(PDF);
        assertThat(service.cvUpdatedAt(Language.EN)).isEmpty();
        service.uploadCv(Language.EN, english);
        assertThat(service.currentCv(Language.EN).content()).isEqualTo(english);
        assertThat(service.currentCv(Language.SV).content()).isEqualTo(PDF);
        service.deleteCv(Language.SV);
        assertThat(service.currentCv(Language.SV).content()).isEqualTo(english);
    }

    @Test
    void deleteRemovesIt() {
        service.uploadCv(Language.SV, PDF);
        service.deleteCv(Language.SV);
        assertThat(service.cvUpdatedAt(Language.SV)).isEmpty();
    }
}
