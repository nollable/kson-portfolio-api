package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.deploy.Deploy;
import nu.kson.portfolio.domain.deploy.DeployHistory;

final class DeployWebMapper {

    private DeployWebMapper() {
    }

    static DeployHistoryResponse toResponse(DeployHistory history) {
        return new DeployHistoryResponse(history.fetchedAt(), history.stale(), history.available(),
                history.deploys().stream().map(DeployWebMapper::toItem).toList());
    }

    private static DeployHistoryResponse.Item toItem(Deploy deploy) {
        return new DeployHistoryResponse.Item(deploy.sha(), deploy.shortSha(), deploy.message(), deploy.startedAt(),
                deploy.duration().toSeconds(), deploy.outcome().name(), deploy.failedStep(), deploy.url(),
                deploy.repo(), null, null);
    }
}
