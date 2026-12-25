package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.application.jobs.port.out.LetterTemplateStore;
import nu.kson.portfolio.domain.Language;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;

/** Table {@code job_letter_template} from Flyway V15. */
@Component
public class LetterTemplateJdbcAdapter implements LetterTemplateStore {

    private final JdbcClient jdbc;

    public LetterTemplateJdbcAdapter(DataSource dataSource) {
        this.jdbc = JdbcClient.create(dataSource);
    }

    @Override
    public Optional<String> load(Language language) {
        return jdbc.sql("select text from job_letter_template where language = :language")
                .param("language", language.name()).query(String.class).optional();
    }

    @Override
    public void save(Language language, String text, Instant at) {
        jdbc.sql("""
                        insert into job_letter_template (language, text, updated_at) values (:language, :text, :at)
                        on conflict (language) do update set text = excluded.text, updated_at = excluded.updated_at""")
                .param("language", language.name()).param("text", text).param("at", Timestamp.from(at)).update();
    }

    @Override
    public void delete(Language language) {
        jdbc.sql("delete from job_letter_template where language = :language").param("language", language.name()).update();
    }
}
