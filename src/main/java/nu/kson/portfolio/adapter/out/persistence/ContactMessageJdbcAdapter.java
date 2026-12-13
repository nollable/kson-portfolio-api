package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.application.contact.port.out.ContactMessageStore;
import nu.kson.portfolio.domain.contact.ContactMessage;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Timestamp;
import java.sql.Types;
import java.time.Instant;

/** Messages from the contact form in {@code contact_message} (Flyway V8). read_at stays null until it is read in admin. */
@Component
public class ContactMessageJdbcAdapter implements ContactMessageStore {

    private static final String INSERT = """
            insert into contact_message (name, email, subject, message, company, received_at)
            values (:name, :email, :subject, :message, :company, :receivedAt)
            returning id""";

    private final JdbcClient jdbc;

    public ContactMessageJdbcAdapter(DataSource dataSource) {
        this.jdbc = JdbcClient.create(dataSource);
    }

    @Override
    public long save(ContactMessage message, Instant receivedAt) {
        return jdbc.sql(INSERT)
                .param("name", message.name())
                .param("email", message.email())
                .param("subject", message.subject())
                .param("message", message.message())
                .param("company", message.company(), Types.VARCHAR)
                .param("receivedAt", Timestamp.from(receivedAt))
                .query(Long.class)
                .single();
    }
}
