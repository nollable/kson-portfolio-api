package nu.kson.portfolio.application.cv.port.in;

import java.time.Instant;

public interface CvAdminUseCase {
    /** Replaces the CV. Throws {@code DomainValidationException} (field "file") when it is empty, too big or not a PDF. */
    Instant uploadCv(byte[] content);

    /** Removes the CV. Does nothing when there is none. */
    void deleteCv();
}
