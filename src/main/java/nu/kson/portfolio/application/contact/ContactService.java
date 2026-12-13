package nu.kson.portfolio.application.contact;

import nu.kson.portfolio.application.contact.port.in.ContactSubmission;
import nu.kson.portfolio.application.contact.port.in.SendContactMessageUseCase;
import nu.kson.portfolio.application.contact.port.out.ContactMessageStore;
import nu.kson.portfolio.application.contact.port.out.ContactNotificationException;
import nu.kson.portfolio.application.contact.port.out.ContactNotifier;
import nu.kson.portfolio.application.contact.port.out.HumanVerifier;
import nu.kson.portfolio.domain.contact.ContactMessage;

import java.lang.System.Logger.Level;
import java.time.Clock;
import java.time.Instant;

/**
 * Order of the checks: honeypot, validation, rate limit, Turnstile. An invalid form is not counted
 * against the limit, so a visitor who fixes a typo is not locked out, and Turnstile is only asked
 * for submissions that passed the cheap checks.
 * <p>
 * The stored message is the source of truth: when the mail fails it is logged, and the visitor
 * still gets a success, since the message is in the admin inbox.
 */
public class ContactService implements SendContactMessageUseCase {

    private final ContactMessageStore store;
    private final ContactNotifier notifier;
    private final HumanVerifier verifier;
    private final ContactRateLimiter limiter;
    private final Clock clock;
    private final System.Logger log;

    public ContactService(ContactMessageStore store, ContactNotifier notifier, HumanVerifier verifier,
                          ContactRateLimiter limiter, Clock clock) {
        this(store, notifier, verifier, limiter, clock, System.getLogger(ContactService.class.getName()));
    }

    ContactService(ContactMessageStore store, ContactNotifier notifier, HumanVerifier verifier,
                   ContactRateLimiter limiter, Clock clock, System.Logger log) {
        this.store = store;
        this.notifier = notifier;
        this.verifier = verifier;
        this.limiter = limiter;
        this.clock = clock;
        this.log = log;
    }

    @Override
    public void send(ContactSubmission submission) {
        if (submission.honeypot() != null && !submission.honeypot().isBlank()) {
            log.log(Level.INFO, "Contact form honeypot was filled in, the message was dropped");
            return;
        }
        ContactMessage message = new ContactMessage(submission.name(), submission.email(), submission.subject(),
                submission.message(), submission.company());
        String ip = submission.clientIp() == null ? "" : submission.clientIp().trim();
        limiter.tryAcquire(ip).ifPresent(retryAfter -> {
            throw new ContactRateLimitedException(retryAfter);
        });
        if (verifier.enabled() && !verifier.verify(submission.turnstileToken(), ip)) {
            throw new HumanVerificationFailedException();
        }
        Instant receivedAt = clock.instant();
        long id = store.save(message, receivedAt);
        try {
            notifier.notify(id, message, receivedAt);
        } catch (ContactNotificationException e) {
            log.log(Level.WARNING, "Contact message {0} is stored, but the mail failed: {1}", id,
                    e.getCause() == null ? e.getMessage() : e.getCause().getMessage());
        } catch (RuntimeException e) {
            log.log(Level.ERROR, "Contact message " + id + " is stored, but the mail failed unexpectedly", e);
        }
    }
}
