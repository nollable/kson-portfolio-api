package nu.kson.portfolio.application.contact;

import nu.kson.portfolio.application.contact.port.in.ContactSubmission;
import nu.kson.portfolio.application.contact.port.out.ContactMessageStore;
import nu.kson.portfolio.application.contact.port.out.ContactNotificationException;
import nu.kson.portfolio.application.contact.port.out.ContactNotifier;
import nu.kson.portfolio.application.contact.port.out.HumanVerifier;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.contact.ContactMessage;
import nu.kson.portfolio.support.MutableClock;
import nu.kson.portfolio.support.RecordingLogger;
import org.junit.jupiter.api.Test;

import java.lang.System.Logger.Level;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ContactServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-13T10:00:00Z");
    private static final String IP = "203.0.113.7";

    private record Saved(ContactMessage message, Instant receivedAt) {
    }

    private static final class FakeStore implements ContactMessageStore {
        final List<Saved> saved = new ArrayList<>();

        @Override
        public long save(ContactMessage message, Instant receivedAt) {
            saved.add(new Saved(message, receivedAt));
            return saved.size();
        }
    }

    private static final class FakeNotifier implements ContactNotifier {
        final List<Long> notified = new ArrayList<>();
        RuntimeException failure;

        @Override
        public void notify(long id, ContactMessage message, Instant receivedAt) {
            if (failure != null) {
                throw failure;
            }
            notified.add(id);
        }
    }

    private static final class FakeVerifier implements HumanVerifier {
        boolean enabled;
        String validToken = "ok-token";
        String lastIp;
        int calls;

        @Override
        public boolean enabled() {
            return enabled;
        }

        @Override
        public boolean verify(String token, String clientIp) {
            calls++;
            lastIp = clientIp;
            return validToken.equals(token);
        }
    }

    private final FakeStore store = new FakeStore();
    private final FakeNotifier notifier = new FakeNotifier();
    private final FakeVerifier verifier = new FakeVerifier();
    private final MutableClock clock = new MutableClock(NOW);
    private final RecordingLogger log = new RecordingLogger();
    private final ContactService service = new ContactService(store, notifier, verifier,
            new ContactRateLimiter(2, Duration.ofHours(1), clock), clock, log);

    private static ContactSubmission valid() {
        return new ContactSubmission("Anna", "anna@example.com", "Hej", "Ett jobb?", null, "", null, IP);
    }

    private static ContactSubmission withHoneypot(String honeypot) {
        return new ContactSubmission("Anna", "anna@example.com", "Hej", "Ett jobb?", null, honeypot, null, IP);
    }

    private static ContactSubmission withToken(String token) {
        return new ContactSubmission("Anna", "anna@example.com", "Hej", "Ett jobb?", null, null, token, IP);
    }

    @Test
    void aValidMessageIsStoredWithTheTimeAndMailed() {
        service.send(valid());
        assertThat(store.saved).containsExactly(
                new Saved(new ContactMessage("Anna", "anna@example.com", "Hej", "Ett jobb?", null), NOW));
        assertThat(notifier.notified).containsExactly(1L);
    }

    @Test
    void aFilledHoneypotIsDroppedWithoutAnError() {
        service.send(withHoneypot("https://spam.example"));
        assertThat(store.saved).isEmpty();
        assertThat(notifier.notified).isEmpty();
    }

    @Test
    void aFilledHoneypotIsNotCountedAgainstTheLimit() {
        service.send(withHoneypot("x"));
        service.send(withHoneypot("x"));
        service.send(valid());
        assertThat(store.saved).hasSize(1);
    }

    @Test
    void anInvalidMessageIsRejectedAndNotStored() {
        ContactSubmission invalid = new ContactSubmission("Anna", "inte-en-adress", "Hej", "Text", null, null, null, IP);
        assertThatThrownBy(() -> service.send(invalid)).isInstanceOf(DomainValidationException.class);
        assertThat(store.saved).isEmpty();
    }

    @Test
    void anInvalidMessageIsNotCountedAgainstTheLimit() {
        ContactSubmission invalid = new ContactSubmission("", "anna@example.com", "Hej", "Text", null, null, null, IP);
        for (int i = 0; i < 3; i++) {
            assertThatThrownBy(() -> service.send(invalid)).isInstanceOf(DomainValidationException.class);
        }
        service.send(valid());
        assertThat(store.saved).hasSize(1);
    }

    @Test
    void tooManyMessagesFromOneIpAreRejectedWithRetryAfter() {
        service.send(valid());
        service.send(valid());
        assertThatThrownBy(() -> service.send(valid()))
                .isInstanceOf(ContactRateLimitedException.class)
                .extracting(e -> ((ContactRateLimitedException) e).getRetryAfter())
                .isEqualTo(Duration.ofHours(1));
        assertThat(store.saved).hasSize(2);
    }

    @Test
    void turnstileIsNotAskedWhenItIsDisabled() {
        service.send(valid());
        assertThat(verifier.calls).isZero();
        assertThat(store.saved).hasSize(1);
    }

    @Test
    void aValidTurnstileTokenIsAcceptedAndTheIpIsPassedOn() {
        verifier.enabled = true;
        service.send(withToken("ok-token"));
        assertThat(store.saved).hasSize(1);
        assertThat(verifier.lastIp).isEqualTo(IP);
    }

    @Test
    void anInvalidTurnstileTokenIsRejectedAndNotStored() {
        verifier.enabled = true;
        assertThatThrownBy(() -> service.send(withToken("bad"))).isInstanceOf(HumanVerificationFailedException.class);
        assertThat(store.saved).isEmpty();
    }

    @Test
    void aMissingTurnstileTokenIsRejectedWhenItIsEnabled() {
        verifier.enabled = true;
        assertThatThrownBy(() -> service.send(valid())).isInstanceOf(HumanVerificationFailedException.class);
    }

    @Test
    void aFailedMailStillStoresTheMessageAndLogsAWarning() {
        notifier.failure = new ContactNotificationException("Could not mail", new IllegalStateException("SMTP down"));
        service.send(valid());
        assertThat(store.saved).hasSize(1);
        assertThat(log.at(Level.WARNING)).singleElement()
                .satisfies(e -> assertThat(e.message()).contains("SMTP down"));
    }

    @Test
    void anUnexpectedMailErrorStillStoresTheMessageAndLogsAnError() {
        notifier.failure = new IllegalStateException("bug");
        service.send(valid());
        assertThat(store.saved).hasSize(1);
        assertThat(log.at(Level.ERROR)).hasSize(1);
    }
}
