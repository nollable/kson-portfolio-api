package nu.kson.portfolio.domain.stats;

import nu.kson.portfolio.domain.DomainValidationException;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class EventTypeTest {

    @Test
    void missingMeansClick() {
        assertThat(EventType.fromClient(null)).isEqualTo(EventType.CLICK);
        assertThat(EventType.fromClient(" ")).isEqualTo(EventType.CLICK);
    }

    @Test
    void readsTheTypesTheBrowserMaySend() {
        assertThat(EventType.fromClient("pageview")).isEqualTo(EventType.PAGEVIEW);
        assertThat(EventType.fromClient("Section")).isEqualTo(EventType.SECTION);
    }

    @Test
    void visitsAndUnknownTypesAreRejected() {
        assertThatThrownBy(() -> EventType.fromClient("visit")).isInstanceOf(DomainValidationException.class);
        assertThatThrownBy(() -> EventType.fromClient("hover")).isInstanceOf(DomainValidationException.class);
        assertThatThrownBy(() -> EventType.fromClient("link_open")).isInstanceOf(DomainValidationException.class);
    }
}
