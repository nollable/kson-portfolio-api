package nu.kson.portfolio.application.deploy.port.in;

import nu.kson.portfolio.domain.deploy.DeployHistory;

public interface GetDeployHistoryUseCase {

    /** The latest deploys, newest first. Never throws: an unreachable source gives an unavailable or stale history. */
    DeployHistory getDeployHistory();
}
