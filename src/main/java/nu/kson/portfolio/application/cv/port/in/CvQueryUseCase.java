package nu.kson.portfolio.application.cv.port.in;

import nu.kson.portfolio.domain.cv.Cv;

import java.time.Instant;
import java.util.Optional;

public interface CvQueryUseCase {
    /** The CV, or {@code CvNotFoundException} when none has been uploaded. */
    Cv currentCv();

    /** When the CV was last replaced, empty when there is none. Cheap: does not read the file. */
    Optional<Instant> cvUpdatedAt();
}
