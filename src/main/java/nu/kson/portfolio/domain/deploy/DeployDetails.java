package nu.kson.portfolio.domain.deploy;

import java.time.Duration;

/** What the jobs of a run tell. Everything may be null. */
public record DeployDetails(String failedStep, Duration tests, Duration build) {
}
