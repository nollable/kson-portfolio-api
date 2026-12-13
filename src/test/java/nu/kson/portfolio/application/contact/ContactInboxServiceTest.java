package nu.kson.portfolio.application.contact;

import nu.kson.portfolio.application.contact.port.out.ContactInbox;
import nu.kson.portfolio.domain.contact.ReceivedContactMessage;
import nu.kson.portfolio.domain.contact.ContactMessage;
import nu.kson.portfolio.support.MutableClock;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

class ContactInboxServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-13T12:00:00Z");
    private static final long ID = 7L;

    private static final class FakeContactInbox implements ContactInbox {
        List<ReceivedContactMessage> findAllResult;
        boolean setReadAtSuccess;
        boolean deleteSuccess;
        Instant readAtCall;
        Long idCall;

        @Override
        public List<ReceivedContactMessage> findAll() {
            return findAllResult;
        }

        @Override
        public boolean setReadAt(long id, Instant readAt) {
            idCall = id;
            readAtCall = readAt;
            return setReadAtSuccess;
        }

        @Override
        public boolean delete(long id) {
            idCall = id;
            return deleteSuccess;
        }
    }

    private final FakeContactInbox inbox = new FakeContactInbox();
    private final MutableClock clock = new MutableClock(NOW);
    private final ContactInboxService service = new ContactInboxService(inbox, clock);

    @Test
    void listReturnsExactlyWhatFindAllReturnsInTheSameOrder() {
        ReceivedContactMessage message = new ReceivedContactMessage(1L, new ContactMessage("Anna", "anna@example.com", "Hej", "Ett jobb?", null), NOW, null);
        inbox.findAllResult = List.of(message);

        assertThat(service.list()).containsExactly(message);
    }

    @Test
    void markReadTrueCallsSetReadAtWithTheCurrentTime() {
        inbox.setReadAtSuccess = true;
        service.markRead(ID, true);

        assertThat(inbox.idCall).isEqualTo(ID);
        assertThat(inbox.readAtCall).isEqualTo(NOW);
    }

    @Test
    void markReadFalseCallsSetReadAtWithNull() {
        inbox.setReadAtSuccess = true;
        service.markRead(ID, false);

        assertThat(inbox.idCall).isEqualTo(ID);
        assertThat(inbox.readAtCall).isNull();
    }

    @Test
    void markReadOnNonExistingIdThrowsContactMessageNotFoundException() {
        inbox.setReadAtSuccess = false;
        assertThatThrownBy(() -> service.markRead(ID, true))
                .isInstanceOf(ContactMessageNotFoundException.class)
                .extracting("id")
                .isEqualTo(ID);
    }

    @Test
    void deleteCallsThePortDelete() {
        inbox.deleteSuccess = true;
        service.delete(ID);

        assertThat(inbox.idCall).isEqualTo(ID);
    }

    @Test
    void deleteOnNonExistingIdThrowsContactMessageNotFoundException() {
        inbox.deleteSuccess = false;
        assertThatThrownBy(() -> service.delete(ID))
                .isInstanceOf(ContactMessageNotFoundException.class)
                .extracting("id")
                .isEqualTo(ID);
    }
}
