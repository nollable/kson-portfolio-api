package nu.kson.portfolio.application.deploy.port.out;

import nu.kson.portfolio.domain.deploy.Deploy;

import java.util.List;

public interface DeployReader {

    /** False when the source is not configured. Then {@link #readLatest()} is never called. */
    boolean enabled();

    /**
     * The latest deploys, newest first.
     *
     * @throws DeployReadException when the source cannot be reached or answers with an error
     */
    List<Deploy> readLatest();
}
