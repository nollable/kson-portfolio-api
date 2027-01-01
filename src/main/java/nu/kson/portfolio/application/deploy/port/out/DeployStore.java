package nu.kson.portfolio.application.deploy.port.out;

import nu.kson.portfolio.domain.deploy.DeployDetails;
import nu.kson.portfolio.domain.deploy.DeployRun;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

/** The finished runs. A running one is never saved. */
public interface DeployStore {

    /**
     * Adds the runs that are new, all or none. A run that is already there is only changed when it has been run again,
     * and then its details are forgotten.
     */
    void save(List<DeployRun> runs);

    Optional<Instant> newestStart(String repo);

    Optional<Instant> oldestStart(String repo);

    /** The latest runs of these repositories, newest first. */
    List<DeployRun> latest(List<String> repos, int count);

    void saveDetails(long runId, DeployDetails details);

    /** When the runs of these repositories started, from {@code from} and on. */
    List<Instant> startedSince(List<String> repos, Instant from);
}
