package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.TestcontainersConfiguration;
import nu.kson.portfolio.application.contact.port.in.ContactInboxUseCase;
import nu.kson.portfolio.domain.contact.ContactMessage;
import nu.kson.portfolio.domain.contact.ReceivedContactMessage;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Given test for T40. Runs against Postgres in Testcontainers. Other tests write to contact_message too,
 * so the tests never count rows: they look up their own rows by the id that save returned.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class ContactInboxJdbcAdapterTest {

    private static final Instant TEN = Instant.parse("2026-12-13T10:00:00Z");
    private static final Instant ELEVEN = Instant.parse("2026-12-13T11:00:00Z");
    private static final ContactMessage MESSAGE =
            new ContactMessage("Anna", "anna@example.com", "Hej", "Rad 1\nRad 2", "Acme");

    private final ContactInboxJdbcAdapter inbox;
    private final ContactMessageJdbcAdapter store;
    private final ContactInboxUseCase useCase;

    @Autowired
    ContactInboxJdbcAdapterTest(ContactInboxJdbcAdapter inbox, ContactMessageJdbcAdapter store, ContactInboxUseCase useCase) {
        this.inbox = inbox;
        this.store = store;
        this.useCase = useCase;
    }

    private Optional<ReceivedContactMessage> find(long id) {
        return inbox.findAll().stream().filter(m -> m.id() == id).findFirst();
    }

    private static int indexOf(List<ReceivedContactMessage> messages, long id) {
        for (int i = 0; i < messages.size(); i++) {
            if (messages.get(i).id() == id) {
                return i;
            }
        }
        return -1;
    }

    @Test
    void findAllContainsASavedMessageWithAllFieldsAsUnread() {
        long id = store.save(MESSAGE, TEN);
        assertThat(find(id)).hasValueSatisfying(m -> {
            assertThat(m.message()).isEqualTo(MESSAGE);
            assertThat(m.receivedAt()).isEqualTo(TEN);
            assertThat(m.readAt()).isNull();
            assertThat(m.read()).isFalse();
        });
    }

    @Test
    void aMissingCompanyComesBackAsNull() {
        long id = store.save(new ContactMessage("Anna", "anna@example.com", "Hej", "Text", null), TEN);
        assertThat(find(id)).hasValueSatisfying(m -> assertThat(m.message().company()).isNull());
    }

    @Test
    void aNewerMessageComesBeforeAnOlderOne() {
        long older = store.save(MESSAGE, TEN);
        long newer = store.save(MESSAGE, ELEVEN);
        List<ReceivedContactMessage> all = inbox.findAll();
        assertThat(indexOf(all, newer)).isNotNegative().isLessThan(indexOf(all, older));
    }

    @Test
    void setReadAtStoresTheTime() {
        long id = store.save(MESSAGE, TEN);
        assertThat(inbox.setReadAt(id, ELEVEN)).isTrue();
        assertThat(find(id)).hasValueSatisfying(m -> assertThat(m.readAt()).isEqualTo(ELEVEN));
    }

    @Test
    void setReadAtNullMakesTheMessageUnreadAgain() {
        long id = store.save(MESSAGE, TEN);
        inbox.setReadAt(id, ELEVEN);
        assertThat(inbox.setReadAt(id, null)).isTrue();
        assertThat(find(id)).hasValueSatisfying(m -> assertThat(m.read()).isFalse());
    }

    @Test
    void setReadAtOnAnUnknownIdReturnsFalse() {
        assertThat(inbox.setReadAt(Long.MAX_VALUE, ELEVEN)).isFalse();
    }

    @Test
    void deleteRemovesTheMessage() {
        long id = store.save(MESSAGE, TEN);
        assertThat(inbox.delete(id)).isTrue();
        assertThat(find(id)).isEmpty();
    }

    @Test
    void deleteOnAnUnknownIdReturnsFalse() {
        assertThat(inbox.delete(Long.MAX_VALUE)).isFalse();
    }

    /** The use case bean from ApplicationConfig must read from this adapter. */
    @Test
    void theUseCaseBeanListsTheStoredMessages() {
        long id = store.save(MESSAGE, TEN);
        assertThat(useCase.list()).extracting(ReceivedContactMessage::id).contains(id);
    }
}
