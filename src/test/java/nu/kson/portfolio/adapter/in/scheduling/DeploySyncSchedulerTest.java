package nu.kson.portfolio.adapter.in.scheduling;

import nu.kson.portfolio.domain.deploy.DeployHistory;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;

class DeploySyncSchedulerTest {

    @Test
    void readsTheDeployHistory() {
        AtomicInteger calls = new AtomicInteger();
        new DeploySyncScheduler(() -> {
            calls.incrementAndGet();
            return DeployHistory.unavailable(Instant.parse("2026-01-01T10:00:00Z"));
        }).sync();
        assertThat(calls).hasValue(1);
    }
}
