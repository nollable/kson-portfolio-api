package nu.kson.portfolio.application.cv.port.out;

import nu.kson.portfolio.domain.cv.Cv;

import java.time.Instant;
import java.util.Optional;

public interface CvStore {
    void save(Cv cv);

    Optional<Cv> load();

    Optional<Instant> updatedAt();

    void delete();
}
