package nu.kson.portfolio.application.cv.port.out;

import nu.kson.portfolio.domain.Language;
import nu.kson.portfolio.domain.cv.Cv;

import java.time.Instant;
import java.util.Optional;

/** One CV per language. */
public interface CvStore {
    void save(Language language, Cv cv);

    Optional<Cv> load(Language language);

    Optional<Instant> updatedAt(Language language);

    void delete(Language language);
}
