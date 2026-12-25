package nu.kson.portfolio.application.cv.port.in;

import nu.kson.portfolio.domain.Language;

import java.time.Instant;

public interface CvAdminUseCase {
    /** Replaces the CV in that language. Throws {@code DomainValidationException} (field "file") when it is empty, too big or not a PDF. */
    Instant uploadCv(Language language, byte[] content);

    /** Removes the CV in that language. Does nothing when there is none. */
    void deleteCv(Language language);
}
