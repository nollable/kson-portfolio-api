package nu.kson.portfolio.application.deploy;

import nu.kson.portfolio.application.deploy.port.out.DeployReadException;
import nu.kson.portfolio.application.deploy.port.out.DeployReader;
import nu.kson.portfolio.domain.deploy.Deploy;
import nu.kson.portfolio.domain.deploy.DeployHistory;
import nu.kson.portfolio.domain.deploy.DeployOutcome;
import nu.kson.portfolio.support.MutableClock;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class DeployHistoryServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-10T10:00:00Z");
    private static final Duration TTL = Duration.ofMinutes(5);
    private static final Deploy DEPLOY = new Deploy("0c9d4a8f1e2b", "feat: frontend", NOW.minusSeconds(600),
            Duration.ofSeconds(242), DeployOutcome.SUCCEEDED, null, null, "kson-portfolio-api");

    /** Answers with DEPLOY, or throws when failing is set. Counts the reads. */
    private static final class FakeReader implements DeployReader {
        boolean enabled = true;
        boolean failing;
        int reads;

        @Override
        public boolean enabled() {
            return enabled;
        }

        @Override
        public List<Deploy> readLatest() {
            reads++;
            if (failing) {
                throw new DeployReadException("GitHub is down", null);
            }
            return List.of(DEPLOY);
        }
    }

    private final FakeReader reader = new FakeReader();
    private final MutableClock clock = new MutableClock(NOW);
    private final DeployHistoryService service = new DeployHistoryService(reader, clock, TTL);

    @Test
    void returnsTheDeploysFromTheReader() {
        DeployHistory history = service.getDeployHistory();
        assertThat(history.deploys()).containsExactly(DEPLOY);
        assertThat(history.available()).isTrue();
        assertThat(history.stale()).isFalse();
        assertThat(history.fetchedAt()).isEqualTo(NOW);
    }

    @Test
    void servesTheCacheWithinTheTtl() {
        service.getDeployHistory();
        clock.advance(TTL.minusSeconds(1));
        service.getDeployHistory();
        assertThat(reader.reads).isEqualTo(1);
    }

    @Test
    void readsAgainAfterTheTtl() {
        service.getDeployHistory();
        clock.advance(TTL);
        service.getDeployHistory();
        assertThat(reader.reads).isEqualTo(2);
    }

    @Test
    void isUnavailableWhenTheReaderIsDisabled() {
        reader.enabled = false;
        DeployHistory history = service.getDeployHistory();
        assertThat(history.available()).isFalse();
        assertThat(history.deploys()).isEmpty();
        assertThat(reader.reads).isZero();
    }

    @Test
    void isUnavailableWhenTheFirstReadFails() {
        reader.failing = true;
        DeployHistory history = service.getDeployHistory();
        assertThat(history.available()).isFalse();
        assertThat(history.deploys()).isEmpty();
    }

    @Test
    void servesTheLastKnownDeploysAsStaleWhenTheReaderFails() {
        service.getDeployHistory();
        reader.failing = true;
        clock.advance(TTL);
        DeployHistory history = service.getDeployHistory();
        assertThat(history.deploys()).containsExactly(DEPLOY);
        assertThat(history.stale()).isTrue();
        assertThat(history.fetchedAt()).isEqualTo(NOW);
    }

    @Test
    void cachesAFailedReadToo() {
        reader.failing = true;
        service.getDeployHistory();
        service.getDeployHistory();
        assertThat(reader.reads).isEqualTo(1);
    }

    @Test
    void anUnexpectedExceptionNeverReachesTheCaller() {
        DeployReader broken = new DeployReader() {
            @Override
            public boolean enabled() {
                return true;
            }

            @Override
            public List<Deploy> readLatest() {
                throw new IllegalStateException("bug");
            }
        };
        DeployHistory history = new DeployHistoryService(broken, clock, TTL).getDeployHistory();
        assertThat(history.available()).isFalse();
    }
}
