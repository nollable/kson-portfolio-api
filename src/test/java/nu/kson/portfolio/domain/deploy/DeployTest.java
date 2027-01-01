package nu.kson.portfolio.domain.deploy;

import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class DeployTest {

    private static final Instant START = Instant.parse("2026-12-10T10:00:00Z");

    private static Deploy deploy(String message, Duration duration, DeployOutcome outcome, String failedStep) {
        return new Deploy("0c9d4a8f1e2b3c4d", message, START, duration, outcome, failedStep, null, "kson-portfolio-api");
    }

    @Test
    void keepsOnlyTheFirstLineOfTheMessage() {
        assertThat(deploy("feat: frontend\n\nLonger body", Duration.ZERO, DeployOutcome.SUCCEEDED, null).message())
                .isEqualTo("feat: frontend");
    }

    @Test
    void shortensLongMessages() {
        String message = deploy("x".repeat(150), Duration.ZERO, DeployOutcome.SUCCEEDED, null).message();
        assertThat(message).hasSize(Deploy.MAX_MESSAGE).endsWith("…");
    }

    @Test
    void missingMessageBecomesEmpty() {
        assertThat(deploy(null, Duration.ZERO, DeployOutcome.SUCCEEDED, null).message()).isEmpty();
    }

    @Test
    void negativeDurationBecomesZero() {
        assertThat(deploy("m", Duration.ofSeconds(-5), DeployOutcome.SUCCEEDED, null).duration()).isEqualTo(Duration.ZERO);
    }

    @Test
    void failedStepIsKeptOnlyForFailedDeploys() {
        assertThat(deploy("m", Duration.ZERO, DeployOutcome.FAILED, "test").failedStep()).isEqualTo("test");
        assertThat(deploy("m", Duration.ZERO, DeployOutcome.SUCCEEDED, "test").failedStep()).isNull();
    }

    @Test
    void shortShaIsSevenCharacters() {
        assertThat(deploy("m", Duration.ZERO, DeployOutcome.SUCCEEDED, null).shortSha()).isEqualTo("0c9d4a8");
    }

    @Test
    void requiresSha() {
        assertThatThrownBy(() -> new Deploy(null, "m", START, Duration.ZERO, DeployOutcome.SUCCEEDED, null, null, "kson-portfolio-api"))
                .isInstanceOf(NullPointerException.class);
    }
}
