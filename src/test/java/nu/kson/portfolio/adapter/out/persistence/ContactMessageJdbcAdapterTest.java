package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.TestcontainersConfiguration;
import nu.kson.portfolio.domain.contact.ContactMessage;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

import javax.sql.DataSource;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/** Runs against Postgres in Testcontainers, so the V8 migration and the SQL are tested for real. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class ContactMessageJdbcAdapterTest {

    private static final Instant RECEIVED = Instant.parse("2026-12-13T10:00:00Z");

    private final ContactMessageJdbcAdapter store;
    private final JdbcClient jdbc;

    @Autowired
    ContactMessageJdbcAdapterTest(ContactMessageJdbcAdapter store, DataSource dataSource) {
        this.store = store;
        this.jdbc = JdbcClient.create(dataSource);
    }

    private Map<String, Object> row(long id) {
        return jdbc.sql("select * from contact_message where id = :id").param("id", id).query().singleRow();
    }

    @Test
    void storesEveryFieldAsUnread() {
        long id = store.save(new ContactMessage("Anna", "anna@example.com", "Hej", "Rad 1\nRad 2", "Acme"), RECEIVED);
        Map<String, Object> row = row(id);
        assertThat(row).containsEntry("name", "Anna")
                .containsEntry("email", "anna@example.com")
                .containsEntry("subject", "Hej")
                .containsEntry("message", "Rad 1\nRad 2")
                .containsEntry("company", "Acme");
        assertThat(((Timestamp) row.get("received_at")).toInstant()).isEqualTo(RECEIVED);
        assertThat(row.get("read_at")).isNull();
    }

    @Test
    void storesAMissingCompanyAsNull() {
        long id = store.save(new ContactMessage("Anna", "anna@example.com", "Hej", "Text", null), RECEIVED);
        assertThat(row(id).get("company")).isNull();
    }

    @Test
    void everyMessageGetsItsOwnId() {
        ContactMessage message = new ContactMessage("Anna", "anna@example.com", "Hej", "Text", null);
        assertThat(store.save(message, RECEIVED)).isNotEqualTo(store.save(message, RECEIVED));
    }
}
