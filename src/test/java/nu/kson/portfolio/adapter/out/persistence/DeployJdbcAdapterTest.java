package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.TestcontainersConfiguration;
import nu.kson.portfolio.domain.deploy.Deploy;
import nu.kson.portfolio.domain.deploy.DeployDetails;
import nu.kson.portfolio.domain.deploy.DeployOutcome;
import nu.kson.portfolio.domain.deploy.DeployRun;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** Against Postgres in Testcontainers. Each test uses its own repository, since the database is shared. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class DeployJdbcAdapterTest {

    private static final Instant NOON = Instant.parse("2003-05-01T12:00:00Z");

    private final DeployJdbcAdapter adapter;

    @Autowired
    DeployJdbcAdapterTest(DeployJdbcAdapter adapter) {
        this.adapter = adapter;
    }

    private static DeployRun run(long id, String repo, Instant at, DeployOutcome outcome) {
        return new DeployRun(id, new Deploy("sha" + id, "message", at, Duration.ofSeconds(90), outcome, null,
                "https://example.test/" + id, repo));
    }

    @Test
    void theLatestRunsComeNewestFirstWithTheirDetails() {
        DeployRun old = run(9001, "latest", NOON, DeployOutcome.SUCCEEDED);
        DeployRun failed = run(9002, "latest", NOON.plusSeconds(60), DeployOutcome.FAILED);
        adapter.save(List.of(old, failed));
        DeployDetails details = new DeployDetails("Build", Duration.ofSeconds(70), Duration.ofSeconds(40));

        adapter.saveDetails(9002, details);

        assertThat(adapter.latest(List.of("latest"), 10))
                .containsExactly(new DeployRun(9002, failed.deploy().withDetails(details)), old);
        assertThat(adapter.latest(List.of("latest"), 1)).hasSize(1);
        assertThat(adapter.newestStart("latest")).contains(NOON.plusSeconds(60));
        assertThat(adapter.oldestStart("latest")).contains(NOON);
    }

    @Test
    void theSameRunIsNeverSavedTwice() {
        DeployRun run = run(9010, "twice", NOON, DeployOutcome.SUCCEEDED);
        adapter.save(List.of(run));
        adapter.saveDetails(9010, new DeployDetails(null, Duration.ofSeconds(5), null));

        adapter.save(List.of(run));

        assertThat(adapter.latest(List.of("twice"), 10)).singleElement()
                .satisfies(saved -> assertThat(saved.deploy().tests()).isEqualTo(Duration.ofSeconds(5)));
        assertThat(adapter.startedSince(List.of("twice"), NOON)).containsExactly(NOON);
    }

    @Test
    void aRunThatIsRunAgainReplacesItsRow() {
        adapter.save(List.of(run(9020, "rerun", NOON, DeployOutcome.FAILED)));
        adapter.saveDetails(9020, new DeployDetails("Build", Duration.ofSeconds(5), null));

        DeployRun again = run(9020, "rerun", NOON.plusSeconds(600), DeployOutcome.SUCCEEDED);
        adapter.save(List.of(again));

        assertThat(adapter.latest(List.of("rerun"), 10)).containsExactly(again);
    }

    @Test
    void anUnknownRepositoryHasNothing() {
        assertThat(adapter.newestStart("nothing")).isEmpty();
        assertThat(adapter.latest(List.of(), 10)).isEmpty();
    }
}
