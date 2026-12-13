package nu.kson.portfolio.application.contact.port.out;

import nu.kson.portfolio.domain.contact.ContactMessage;

import java.time.Instant;

public interface ContactMessageStore {

    /** Stores the message as unread and returns its id. */
    long save(ContactMessage message, Instant receivedAt);
}
