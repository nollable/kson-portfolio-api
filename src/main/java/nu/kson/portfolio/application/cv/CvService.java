package nu.kson.portfolio.application.cv;

import nu.kson.portfolio.application.cv.port.in.CvAdminUseCase;
import nu.kson.portfolio.application.cv.port.in.CvQueryUseCase;
import nu.kson.portfolio.application.cv.port.out.CvStore;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.Language;
import nu.kson.portfolio.domain.cv.Cv;

import java.time.Clock;
import java.time.Instant;
import java.util.Optional;

public class CvService implements CvQueryUseCase, CvAdminUseCase {

    private final CvStore store;
    private final Clock clock;
    private final long maxBytes;

    public CvService(CvStore store, Clock clock, long maxBytes) {
        this.store = store;
        this.clock = clock;
        this.maxBytes = maxBytes;
    }

    @Override
    public Cv currentCv(Language language) {
        return store.load(language).or(() -> store.load(language.other())).orElseThrow(CvNotFoundException::new);
    }

    @Override
    public Optional<Instant> cvUpdatedAt(Language language) {
        return store.updatedAt(language);
    }

    @Override
    public Instant uploadCv(Language language, byte[] content) {
        if (content != null && content.length > maxBytes) {
            throw new DomainValidationException("file", "The CV must not exceed " + (maxBytes / (1024 * 1024)) + " MB");
        }
        Cv cv = new Cv(content, clock.instant());
        store.save(language, cv);
        return cv.updatedAt();
    }

    @Override
    public void deleteCv(Language language) {
        store.delete(language);
    }
}
