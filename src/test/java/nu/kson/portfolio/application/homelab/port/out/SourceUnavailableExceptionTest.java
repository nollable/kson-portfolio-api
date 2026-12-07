package nu.kson.portfolio.application.homelab.port.out;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class SourceUnavailableExceptionTest {

    @Test
    void keepsMessageAndCause() {
        RuntimeException cause = new RuntimeException("cause");

        SourceUnavailableException exception = new SourceUnavailableException("down", cause);

        assertThat(exception).hasMessage("down");
        assertThat(exception.getCause()).isSameAs(cause);
    }
}
