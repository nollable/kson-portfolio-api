package nu.kson.portfolio.application.jobs.port.in;

import nu.kson.portfolio.domain.Language;

/** The general cover letters, one per language, that a letter for one application starts from. */
public interface LetterTemplateUseCase {

    /** Empty when none has been written. */
    String letter(Language language);

    /** An empty text removes the letter. */
    void saveLetter(Language language, String text);
}
