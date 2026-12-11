package nu.kson.portfolio.domain.deploy;

import java.time.Instant;
import java.util.List;
import java.util.Objects;

/**
 * The latest deploys, newest first.
 *
 * @param fetchedAt when the deploys were read from the source
 * @param stale     true when the source failed and these are the last known deploys
 * @param available false when the source is disabled or has never answered; then deploys is empty
 */
public record DeployHistory(List<Deploy> deploys, Instant fetchedAt, boolean stale, boolean available) {

    public DeployHistory {
        Objects.requireNonNull(fetchedAt, "fetchedAt");
        deploys = deploys == null ? List.of() : List.copyOf(deploys);
    }

    public static DeployHistory of(List<Deploy> deploys, Instant fetchedAt) {
        return new DeployHistory(deploys, fetchedAt, false, true);
    }

    public static DeployHistory unavailable(Instant now) {
        return new DeployHistory(List.of(), now, false, false);
    }

    public DeployHistory asStale() {
        return new DeployHistory(deploys, fetchedAt, true, available);
    }
}
