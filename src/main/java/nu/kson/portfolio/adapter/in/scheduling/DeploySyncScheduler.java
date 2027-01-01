package nu.kson.portfolio.adapter.in.scheduling;

import nu.kson.portfolio.application.deploy.port.in.GetDeployHistoryUseCase;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Reads new deploys also when nobody visits, so that visitors rarely wait for GitHub and the first read of the history
 * happens in the background. The use case asks GitHub at most once per cache time. Off with deploys.sync.enabled=false.
 */
@Component
@ConditionalOnProperty(prefix = "deploys.sync", name = "enabled", havingValue = "true", matchIfMissing = true)
public class DeploySyncScheduler {

    private final GetDeployHistoryUseCase deploys;

    public DeploySyncScheduler(GetDeployHistoryUseCase deploys) {
        this.deploys = deploys;
    }

    @Scheduled(initialDelayString = "${deploys.sync.initial-delay-ms:10000}",
            fixedDelayString = "${deploys.sync.interval-ms:300000}")
    public void sync() {
        deploys.getDeployHistory(); // never throws
    }
}
