package nu.kson.portfolio.adapter.in.web;

import java.time.Instant;
import java.util.List;

/** Deploys are newest first. failedStep and url can be null. */
public record DeployHistoryResponse(Instant fetchedAt, boolean stale, boolean available, List<Item> deploys) {

    public record Item(String sha, String shortSha, String message, Instant startedAt, long durationSeconds,
                       String outcome, String failedStep, String url) {
    }
}
