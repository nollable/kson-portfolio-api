package nu.kson.portfolio.application.deploy.port.in;

import nu.kson.portfolio.domain.deploy.DeployDay;

import java.util.List;

public interface GetDeployCalendarUseCase {

    /** Finished deploys per day for the last 140 days in local time, oldest first, today included. Never throws. */
    List<DeployDay> calendar();
}
