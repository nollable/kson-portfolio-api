package nu.kson.portfolio.application.jobs.port.out;

import nu.kson.portfolio.domain.Language;

import java.time.Instant;
import java.util.Optional;

public interface LetterTemplateStore {

    Optional<String> load(Language language);

    void save(Language language, String text, Instant at);

    void delete(Language language);
}
