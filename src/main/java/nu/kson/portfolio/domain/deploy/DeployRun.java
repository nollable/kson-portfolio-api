package nu.kson.portfolio.domain.deploy;

import java.util.Objects;

/** A deploy and the id its run has at the source, so that the same run is never kept twice. */
public record DeployRun(long id, Deploy deploy) {

    public DeployRun {
        Objects.requireNonNull(deploy, "deploy");
    }
}
