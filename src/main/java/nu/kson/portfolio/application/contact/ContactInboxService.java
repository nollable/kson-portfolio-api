package nu.kson.portfolio.application.contact;

import nu.kson.portfolio.application.contact.port.in.ContactInboxUseCase;
import nu.kson.portfolio.application.contact.port.out.ContactInbox;
import nu.kson.portfolio.domain.contact.ReceivedContactMessage;

import java.time.Clock;
import java.time.Instant;
import java.util.List;

public class ContactInboxService implements ContactInboxUseCase {
    private final ContactInbox inbox;
    private final Clock clock;

    public ContactInboxService(ContactInbox inbox, Clock clock) {
        this.inbox = inbox;
        this.clock = clock;
    }

    @Override
    public List<ReceivedContactMessage> list() {
        return inbox.findAll();
    }

    @Override
    public void markRead(long id, boolean read) {
        Instant readAt = read ? clock.instant() : null;
        boolean success = inbox.setReadAt(id, readAt);
        if (!success) {
            throw new ContactMessageNotFoundException(id);
        }
    }

    @Override
    public void delete(long id) {
        boolean success = inbox.delete(id);
        if (!success) {
            throw new ContactMessageNotFoundException(id);
        }
    }
}
