package nu.kson.portfolio.application.deploy.port.out;

import nu.kson.portfolio.domain.deploy.DeployDetails;
import nu.kson.portfolio.domain.deploy.DeployRun;

import java.time.Instant;
import java.util.List;

public interface DeployReader {

    /** False when the source is not configured. Then nothing else is called. */
    boolean enabled();

    /** Names of the repositories that are deployed. */
    List<String> repos();

    /**
     * One page of runs created between from and to, newest first.
     *
     * @param to   null for no upper limit
     * @param page 1 is the newest
     * @throws DeployReadException when the source cannot be reached or answers with an error
     */
    Page readRuns(String repo, Instant from, Instant to, int page);

    /** @throws DeployReadException when the source cannot be reached or answers with an error */
    DeployDetails readDetails(String repo, long runId);

    /**
     * @param more  whether there may be a next page
     * @param found how many runs the source had on the page, also those that are not deploys and so are not in runs
     */
    record Page(List<DeployRun> runs, boolean more, int found) {
    }
}
