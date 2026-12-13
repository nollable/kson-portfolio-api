package nu.kson.portfolio.application.contact.port.in;

public interface SendContactMessageUseCase {

    /**
     * Stores the message and mails it. A submission with the honeypot filled in is dropped
     * without an error, so a bot cannot tell that it was caught.
     *
     * @throws nu.kson.portfolio.domain.DomainValidationException                      when a field is invalid
     * @throws nu.kson.portfolio.application.contact.ContactRateLimitedException       when the IP has sent too many
     * @throws nu.kson.portfolio.application.contact.HumanVerificationFailedException  when Turnstile says no
     */
    void send(ContactSubmission submission);
}
