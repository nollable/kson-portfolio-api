package nu.kson.portfolio.application.contact;

import nu.kson.portfolio.domain.DomainValidationException;

public class ContactMessageNotFoundException extends RuntimeException {
    private final long id;

    public ContactMessageNotFoundException(long id) {
        super("Contact message not found: " + id);
        this.id = id;
    }

    public long getId() {
        return id;
    }
}
