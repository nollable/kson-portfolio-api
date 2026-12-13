package nu.kson.portfolio.domain.contact;

import nu.kson.portfolio.domain.DomainValidationException;

import java.time.Instant;

/**
 * A received contact message with metadata.
 *
 * @param id        unique identifier
 * @param message   the actual contact message
 * @param receivedAt when the message was received
 * @param readAt    when the message was read, null if not yet read
 */
public record ReceivedContactMessage(long id, ContactMessage message, Instant receivedAt, Instant readAt) {

    public ReceivedContactMessage {
        if (id <= 0) {
            throw new DomainValidationException("id", "ID must be positive");
        }
        if (message == null) {
            throw new DomainValidationException("message", "Message is required");
        }
        if (receivedAt == null) {
            throw new DomainValidationException("receivedAt", "Received at is required");
        }
        if (readAt != null && readAt.isBefore(receivedAt)) {
            throw new DomainValidationException("readAt", "Read at cannot be before received at");
        }
    }

    public boolean read() {
        return readAt != null;
    }
}
