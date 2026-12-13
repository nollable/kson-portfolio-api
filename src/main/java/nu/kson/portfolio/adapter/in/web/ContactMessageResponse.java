package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.contact.ReceivedContactMessage;

import java.time.Instant;

/** A message in the admin inbox. Same fields as ContactMessageItem in the frontend. */
public record ContactMessageResponse(long id, String name, String email, String subject, String message,
                                     String company, Instant receivedAt, boolean read) {

    static ContactMessageResponse from(ReceivedContactMessage m) {
        return new ContactMessageResponse(m.id(), m.message().name(), m.message().email(), m.message().subject(),
                m.message().message(), m.message().company(), m.receivedAt(), m.read());
    }
}
