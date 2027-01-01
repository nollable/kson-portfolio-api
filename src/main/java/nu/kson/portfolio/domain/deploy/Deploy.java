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
 * @param tests      from the first test job started to the last one done, null when not known
 * @param build      the same for the build jobs
 */
public record Deploy(String sha, String message, Instant startedAt, Duration duration,
                     DeployOutcome outcome, String failedStep, String url, String repo, Duration tests, Duration build) {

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

    /** Without the times of the jobs. */
    public Deploy(String sha, String message, Instant startedAt, Duration duration,
                  DeployOutcome outcome, String failedStep, String url, String repo) {
        this(sha, message, startedAt, duration, outcome, failedStep, url, repo, null, null);
    }

    public Deploy withDetails(DeployDetails details) {
        return new Deploy(sha, message, startedAt, duration, outcome, details.failedStep(), url, repo,
                details.tests(), details.build());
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
