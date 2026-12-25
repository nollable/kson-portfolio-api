package nu.kson.portfolio.application.jobs;

import nu.kson.portfolio.application.jobs.port.in.LetterTemplateUseCase;
import nu.kson.portfolio.application.jobs.port.out.LetterTemplateStore;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.Language;
import nu.kson.portfolio.domain.jobs.JobDetails;

import java.time.Clock;

public class LetterTemplateService implements LetterTemplateUseCase {

    private final LetterTemplateStore store;
    private final Clock clock;

    public LetterTemplateService(LetterTemplateStore store, Clock clock) {
        this.store = store;
        this.clock = clock;
    }

    @Override
    public String letter(Language language) {
        return store.load(language).orElse("");
    }

    @Override
    public void saveLetter(Language language, String text) {
        if (text == null || text.isBlank()) {
            store.delete(language);
            return;
        }
        String clean = text.strip();
        if (clean.length() > JobDetails.MAX_LETTER) {
            throw new DomainValidationException("text", "Must be at most " + JobDetails.MAX_LETTER + " characters");
        }
        store.save(language, clean, clock.instant());
    }
}
