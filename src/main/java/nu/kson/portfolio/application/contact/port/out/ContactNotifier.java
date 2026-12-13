package nu.kson.portfolio.application.contact.port.out;

import nu.kson.portfolio.domain.contact.ContactMessage;

import java.time.Instant;

public interface ContactNotifier {

    /**
     * Tells the site owner about a stored message, by mail. Does nothing when it is not configured.
     *
     * @throws ContactNotificationException when the message could not be delivered
     */
    void notify(long id, ContactMessage message, Instant receivedAt);
}
