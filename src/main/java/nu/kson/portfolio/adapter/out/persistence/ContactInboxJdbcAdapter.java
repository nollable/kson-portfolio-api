package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.application.contact.port.out.ContactInbox;
import nu.kson.portfolio.domain.contact.ContactMessage;
import nu.kson.portfolio.domain.contact.ReceivedContactMessage;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Timestamp;
import java.sql.Types;
import java.time.Instant;
import java.util.List;

@Component
public class ContactInboxJdbcAdapter implements ContactInbox {
    private static final String FIND_ALL = """
            select id, name, email, subject, message, company, received_at, read_at
            from contact_message
            order by received_at desc, id desc""";

    private static final String SET_READ_AT = """
            update contact_message
            set read_at = :readAt
            where id = :id""";

    private static final String DELETE = """
            delete from contact_message
            where id = :id""";

    private final JdbcClient jdbc;

    public ContactInboxJdbcAdapter(DataSource dataSource) {
        this.jdbc = JdbcClient.create(dataSource);
    }

    @Override
    public List<ReceivedContactMessage> findAll() {
        return jdbc.sql(FIND_ALL)
                .query((rs, rowNum) -> {
                    long id = rs.getLong("id");
                    String name = rs.getString("name");
                    String email = rs.getString("email");
                    String subject = rs.getString("subject");
                    String message = rs.getString("message");
                    String company = rs.getString("company");
                    Instant receivedAt = rs.getTimestamp("received_at").toInstant();
                    Instant readAt = rs.getTimestamp("read_at") != null ? rs.getTimestamp("read_at").toInstant() : null;
                    
                    ContactMessage contactMessage = new ContactMessage(name, email, subject, message, company);
                    return new ReceivedContactMessage(id, contactMessage, receivedAt, readAt);
                })
                .list();
    }

    @Override
    public boolean setReadAt(long id, Instant readAt) {
        return jdbc.sql(SET_READ_AT)
                .param("id", id)
                .param("readAt", readAt == null ? null : Timestamp.from(readAt), Types.TIMESTAMP)
                .update() == 1;
    }

    @Override
    public boolean delete(long id) {
        return jdbc.sql(DELETE)
                .param("id", id)
                .update() == 1;
    }
}
