package nu.kson.portfolio.domain.contact;

import nu.kson.portfolio.domain.DomainValidationException;
import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ReceivedContactMessageTest {

    private static final Instant NOW = Instant.parse("2026-12-13T10:00:00Z");
    private static final ContactMessage MESSAGE = new ContactMessage("Anna", "anna@example.com", "Hej", "Text", null);

    @Test
    void validMessageWithReadAtNullIsCreatedAndReadIsFalse() {
        ReceivedContactMessage received = new ReceivedContactMessage(1, MESSAGE, NOW, null);
        assertThat(received.id()).isEqualTo(1);
        assertThat(received.message()).isEqualTo(MESSAGE);
        assertThat(received.receivedAt()).isEqualTo(NOW);
        assertThat(received.readAt()).isNull();
        assertThat(received.read()).isFalse();
    }

    @Test
    void withReadAtOneMinuteAfterReceivedAtReadIsTrue() {
        ReceivedContactMessage received = new ReceivedContactMessage(1, MESSAGE, NOW, NOW.plusSeconds(60));
        assertThat(received.read()).isTrue();
    }

    @Test
    void idZeroThrowsDomainValidationException() {
        assertThatThrownBy(() -> new ReceivedContactMessage(0, MESSAGE, NOW, null))
                .isInstanceOf(DomainValidationException.class)
                .extracting(e -> ((DomainValidationException) e).getField())
                .isEqualTo("id");
    }

    @Test
    void nullMessageThrowsDomainValidationException() {
        assertThatThrownBy(() -> new ReceivedContactMessage(1, null, NOW, null))
                .isInstanceOf(DomainValidationException.class)
                .extracting(e -> ((DomainValidationException) e).getField())
                .isEqualTo("message");
    }

    @Test
    void nullReceivedAtThrowsDomainValidationException() {
        assertThatThrownBy(() -> new ReceivedContactMessage(1, MESSAGE, null, null))
                .isInstanceOf(DomainValidationException.class)
                .extracting(e -> ((DomainValidationException) e).getField())
                .isEqualTo("receivedAt");
    }

    @Test
    void readAtOneSecondBeforeReceivedAtThrowsDomainValidationException() {
        assertThatThrownBy(() -> new ReceivedContactMessage(1, MESSAGE, NOW, NOW.minusSeconds(1)))
                .isInstanceOf(DomainValidationException.class)
                .extracting(e -> ((DomainValidationException) e).getField())
                .isEqualTo("readAt");
    }
}
