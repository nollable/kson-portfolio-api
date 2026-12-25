package nu.kson.portfolio.application.cv.port.in;

import nu.kson.portfolio.domain.Language;
import nu.kson.portfolio.domain.cv.Cv;

import java.time.Instant;
import java.util.Optional;

public interface CvQueryUseCase {
    /** The CV in that language, or the other one when it is missing. {@code CvNotFoundException} when there is none at all. */
    Cv currentCv(Language language);

    /** When the CV in exactly that language was last replaced, empty when there is none. Cheap: does not read the file. */
    Optional<Instant> cvUpdatedAt(Language language);
}
