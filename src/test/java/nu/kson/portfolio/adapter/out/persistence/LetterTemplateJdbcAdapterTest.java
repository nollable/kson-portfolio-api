package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.TestcontainersConfiguration;
import nu.kson.portfolio.application.jobs.LetterTemplateService;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.Language;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** The service and the table together, against Postgres in Testcontainers. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class LetterTemplateJdbcAdapterTest {

    private final LetterTemplateService letters;

    @Autowired
    LetterTemplateJdbcAdapterTest(LetterTemplateService letters) {
        this.letters = letters;
    }

    @Test
    void oneLetterPerLanguageIsReplacedAndAnEmptyOneRemovesIt() {
        letters.saveLetter(Language.SV, "Hej!");
        letters.saveLetter(Language.SV, " Hej {företag}! ");
        letters.saveLetter(Language.EN, "Hi!");
        assertThat(letters.letter(Language.SV)).isEqualTo("Hej {företag}!");
        assertThat(letters.letter(Language.EN)).isEqualTo("Hi!");
        letters.saveLetter(Language.SV, " ");
        assertThat(letters.letter(Language.SV)).isEmpty();
        assertThatThrownBy(() -> letters.saveLetter(Language.EN, "x".repeat(20_001))).isInstanceOf(DomainValidationException.class);
    }
}
