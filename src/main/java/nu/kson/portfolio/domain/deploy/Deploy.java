package nu.kson.portfolio.domain.deploy;

import java.time.Duration;
import java.time.Instant;
import java.util.Objects;

/**
 * One run of the deploy workflow.
 *
 * @param sha        full commit SHA
 * @param message    first line of the commit message, at most {@value #MAX_MESSAGE} characters
 * @param duration   how long the run took, never negative
 * @param failedStep name of the step that failed, only for {@link DeployOutcome#FAILED}, otherwise null
 * @param url        link to the run on GitHub, or null
 * @param repo       name of the repository, without the owner
 */
public record Deploy(String sha, String message, Instant startedAt, Duration duration,
                     DeployOutcome outcome, String failedStep, String url, String repo) {

    static final int MAX_MESSAGE = 100;

    public Deploy {
        Objects.requireNonNull(sha, "sha");
        Objects.requireNonNull(startedAt, "startedAt");
        Objects.requireNonNull(outcome, "outcome");
        message = firstLine(message);
        duration = duration == null || duration.isNegative() ? Duration.ZERO : duration;
        if (outcome != DeployOutcome.FAILED) {
            failedStep = null;
        }
    }

    /** The first seven characters of the SHA, as GitHub shows it. */
    public String shortSha() {
        return sha.length() <= 7 ? sha : sha.substring(0, 7);
    }

    private static String firstLine(String text) {
        if (text == null) {
            return "";
        }
        String line = text.strip().lines().findFirst().orElse("").strip();
        return line.length() <= MAX_MESSAGE ? line : line.substring(0, MAX_MESSAGE - 1) + "…";
    }
}
