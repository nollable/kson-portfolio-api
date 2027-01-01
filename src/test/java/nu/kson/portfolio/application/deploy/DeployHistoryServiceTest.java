package nu.kson.portfolio.application.deploy;

import nu.kson.portfolio.domain.deploy.Deploy;
import nu.kson.portfolio.domain.deploy.DeployDay;
import nu.kson.portfolio.domain.deploy.DeployDetails;
import nu.kson.portfolio.domain.deploy.DeployHistory;
import nu.kson.portfolio.domain.deploy.DeployOutcome;
import nu.kson.portfolio.domain.deploy.DeployRun;
import nu.kson.portfolio.support.FakeDeployReader;
import nu.kson.portfolio.support.InMemoryDeployStore;
import nu.kson.portfolio.support.MutableClock;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class DeployHistoryServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-10T10:00:00Z");
    private static final Duration TTL = Duration.ofMinutes(5);
    private static final ZoneId ZONE = ZoneId.of("Europe/Stockholm");
    private static final Deploy DEPLOY = new Deploy("0c9d4a8f1e2b", "feat: frontend", NOW.minusSeconds(600),
            Duration.ofSeconds(242), DeployOutcome.SUCCEEDED, null, null, "kson-portfolio-api");

    private final FakeDeployReader reader = new FakeDeployReader();
    private final InMemoryDeployStore store = new InMemoryDeployStore();
    private final MutableClock clock = new MutableClock(NOW);
    private final DeployHistoryService service = new DeployHistoryService(reader, store, clock, TTL, 50, ZONE);

    @BeforeEach
    void oneRun() {
        reader.runs.add(new DeployRun(1, DEPLOY));
    }

    private static DeployRun run(long id, Duration ago, DeployOutcome outcome) {
        return new DeployRun(id, new Deploy("sha" + id, "deploy " + id, NOW.minus(ago), Duration.ofSeconds(60),
                outcome, null, null, "kson-portfolio-api"));
    }

    private static DeployRun run(long id, Duration ago) {
        return run(id, ago, DeployOutcome.SUCCEEDED);
    }

    private void nextSync() {
        clock.advance(TTL);
        service.getDeployHistory();
    }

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
        assertThat(reader.reads).hasSize(1);
    }

    @Test
    void readsAgainAfterTheTtl() {
        service.getDeployHistory();
        reader.runs.add(run(2, Duration.ofMinutes(1)));
        clock.advance(TTL);
        assertThat(service.getDeployHistory().deploys()).extracting(Deploy::sha).containsExactly("sha2", DEPLOY.sha());
    }

    @Test
    void isUnavailableWhenTheReaderIsDisabled() {
        reader.enabled = false;
        DeployHistory history = service.getDeployHistory();
        assertThat(history.available()).isFalse();
        assertThat(history.deploys()).isEmpty();
        assertThat(reader.reads).isEmpty();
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
        assertThat(reader.reads).hasSize(1);
    }

    @Test
    void anUnexpectedExceptionNeverReachesTheCaller() {
        FakeDeployReader broken = new FakeDeployReader() {
            @Override
            public Page readRuns(String repo, Instant from, Instant to, int page) {
                throw new IllegalStateException("bug");
            }
        };
        DeployHistory history = new DeployHistoryService(broken, new InMemoryDeployStore(), clock, TTL, 50, ZONE)
                .getDeployHistory();
        assertThat(history.available()).isFalse();
    }

    @Test
    void theSavedDeploysAreShownWhenGitHubDoesNotAnswerAfterARestart() {
        store.save(List.of(run(7, Duration.ofDays(3))));
        reader.failing = true;

        DeployHistory history = service.getDeployHistory();

        assertThat(history.deploys()).extracting(Deploy::sha).containsExactly("sha7");
        assertThat(history.available()).isTrue();
        assertThat(history.stale()).isTrue();
    }

    @Test
    void theSameRunIsNeverSavedTwice() {
        service.getDeployHistory();
        nextSync();
        nextSync();

        assertThat(store.runs).containsOnlyKeys(1L);
        assertThat(service.getDeployHistory().deploys()).hasSize(1);
    }

    @Test
    void aRunningDeployIsShownButSavedOnlyWhenItIsDone() {
        reader.runs.add(run(2, Duration.ofMinutes(1), DeployOutcome.RUNNING));

        assertThat(service.getDeployHistory().deploys()).extracting(Deploy::outcome)
                .containsExactly(DeployOutcome.RUNNING, DeployOutcome.SUCCEEDED);
        assertThat(store.runs).containsOnlyKeys(1L);

        reader.runs.removeIf(r -> r.id() == 2);
        reader.runs.add(run(2, Duration.ofMinutes(1)));
        nextSync();
        assertThat(store.runs).containsOnlyKeys(1L, 2L);
    }

    @Test
    void aRunThatIsRunAgainTakesTheNewResult() {
        reader.runs.add(run(2, Duration.ofMinutes(9), DeployOutcome.FAILED));
        service.getDeployHistory();
        reader.runs.removeIf(r -> r.id() == 2);
        reader.runs.add(run(2, Duration.ofMinutes(2)));

        nextSync();

        assertThat(store.runs.get(2L).deploy().outcome()).isEqualTo(DeployOutcome.SUCCEEDED);
        assertThat(store.runs).hasSize(2);
    }

    @Test
    void theFirstSyncReadsAHundredAndFortyDaysPageByPage() {
        reader.pageSize = 2;
        reader.runs.add(run(2, Duration.ofDays(30)));
        reader.runs.add(run(3, Duration.ofDays(139)));
        reader.runs.add(run(4, Duration.ofDays(141)));

        service.getDeployHistory();

        assertThat(store.runs).containsOnlyKeys(1L, 2L, 3L);
        assertThat(reader.reads).hasSize(2).first().asString().contains(NOW.minus(Duration.ofDays(140)).toString());
    }

    @Test
    void laterSyncsOnlyReadWhatIsNew() {
        reader.runs.add(run(2, Duration.ofDays(30)));
        service.getDeployHistory();
        reader.reads.clear();

        nextSync();

        assertThat(reader.reads).containsExactly(
                "kson-portfolio-api " + DEPLOY.startedAt().minus(Duration.ofDays(1)) + " null 1");
    }

    @Test
    void aPageWhereEveryRunIsLeftOutDoesNotStopTheRead() {
        reader.pageSize = 1;
        reader.runs.add(run(2, Duration.ofDays(30)));
        reader.runs.add(run(3, Duration.ofDays(60)));
        reader.notDeploys.add(2L);

        service.getDeployHistory();

        assertThat(store.runs).containsOnlyKeys(1L, 3L);
    }

    @Test
    void aNewDeployIsReadAlsoBehindNewerRunsThatAreLeftOut() {
        service.getDeployHistory();
        reader.pageSize = 1;
        reader.runs.add(run(2, Duration.ofMinutes(5)));
        reader.runs.add(run(3, Duration.ofMinutes(1)));
        reader.notDeploys.add(3L);

        nextSync();

        assertThat(store.runs).containsOnlyKeys(1L, 2L);
    }

    @Test
    void runsThatAreLeftOutCountTowardsWhatGitHubAnswersWith() {
        for (long id = 2; id <= DeployHistoryService.SEARCH_LIMIT + 1; id++) {
            reader.runs.add(run(id, Duration.ofMinutes(id)));
            reader.notDeploys.add(id);
        }

        service.getDeployHistory();

        assertThat(reader.reads).hasSize(DeployHistoryService.SEARCH_LIMIT / reader.pageSize);
    }

    @Test
    void aFirstSyncThatStopsGoesOnTheNextTime() {
        reader.pageSize = 1;
        reader.runs.add(run(2, Duration.ofDays(30)));
        reader.runs.add(run(3, Duration.ofDays(60)));
        reader.failFromPage = 2;
        assertThat(service.getDeployHistory().stale()).isTrue();
        assertThat(store.runs).containsOnlyKeys(1L);

        reader.failFromPage = Integer.MAX_VALUE;
        nextSync();

        assertThat(store.runs).containsOnlyKeys(1L, 2L, 3L);
    }

    @Test
    void aSyncAfterARestartGoesOnFromTheOldestSavedRun() {
        reader.runs.add(run(2, Duration.ofDays(30)));
        store.save(List.of(new DeployRun(1, DEPLOY)));

        service.getDeployHistory();

        assertThat(store.runs).containsOnlyKeys(1L, 2L);
    }

    @Test
    void theTimesAreReadForTheLatestRunsOnly() {
        for (int i = 2; i <= 25; i++) {
            reader.runs.add(run(i, Duration.ofDays(i)));
        }
        reader.details = new DeployDetails(null, Duration.ofSeconds(70), Duration.ofSeconds(50));

        service.getDeployHistory();

        assertThat(reader.detailReads).hasSize(DeployHistoryService.TIMED);
        assertThat(store.runs.get(1L).deploy().tests()).isEqualTo(Duration.ofSeconds(70));
        assertThat(store.runs.get(1L).deploy().build()).isEqualTo(Duration.ofSeconds(50));
        assertThat(store.runs.get(25L).deploy().tests()).isNull();
    }

    @Test
    void theJobsOfARunAreReadOnlyOnce() {
        service.getDeployHistory();
        nextSync();

        assertThat(reader.detailReads).containsExactly(1L);
    }

    @Test
    void aFailedRunGetsTheNameOfTheFailedStep() {
        reader.runs.add(run(2, Duration.ofMinutes(1), DeployOutcome.FAILED));
        reader.details = new DeployDetails("Build and test", null, null);

        assertThat(service.getDeployHistory().deploys().getFirst().failedStep()).isEqualTo("Build and test");
    }

    @Test
    void jobsThatCannotBeReadAreTriedAgainAndDoNotMakeTheHistoryStale() {
        reader.failingDetails = true;
        assertThat(service.getDeployHistory().stale()).isFalse();

        reader.failingDetails = false;
        nextSync();

        assertThat(reader.detailReads).containsExactly(1L, 1L);
    }

    @Test
    void severalRepositoriesAreShownTogetherNewestFirst() {
        reader.repos.add("kson-rental");
        reader.runs.add(new DeployRun(2, new Deploy("rental", "rental", NOW.minusSeconds(60), Duration.ZERO,
                DeployOutcome.SUCCEEDED, null, null, "kson-rental")));

        assertThat(service.getDeployHistory().deploys()).extracting(Deploy::repo)
                .containsExactly("kson-rental", "kson-portfolio-api");
    }

    @Test
    void oneRepositoryThatFailsDoesNotStopTheOthers() {
        reader.repos.add("kson-rental");
        reader.failingRepos.add("kson-rental");

        DeployHistory history = service.getDeployHistory();

        assertThat(history.deploys()).containsExactly(DEPLOY);
        assertThat(history.stale()).isTrue();
    }

    private static int countOn(List<DeployDay> days, LocalDate day) {
        return days.stream().filter(d -> d.day().equals(day)).findFirst().orElseThrow().count();
    }

    @Test
    void theCalendarHasAHundredAndFortyDaysEndingToday() {
        List<DeployDay> days = service.calendar();

        assertThat(days).hasSize(140);
        assertThat(days.getFirst().day()).isEqualTo(LocalDate.of(2026, 7, 24));
        assertThat(days.getLast()).isEqualTo(new DeployDay(LocalDate.of(2026, 12, 10), 1));
    }

    /** Sweden is two hours ahead of UTC in the summer and one in the winter. The clocks go back 2026-10-25. */
    @Test
    void theCalendarCountsInSwedishTimeAlsoWhenTheClocksChange() {
        reader.runs.clear();
        reader.runs.add(at(1, "2026-10-24T22:30:00Z")); // 00:30 on the 25th, summer time
        reader.runs.add(at(2, "2026-10-25T22:30:00Z")); // 23:30 on the 25th, winter time
        reader.runs.add(at(3, "2026-10-25T23:30:00Z")); // 00:30 on the 26th

        List<DeployDay> days = service.calendar();

        assertThat(countOn(days, LocalDate.of(2026, 10, 24))).isZero();
        assertThat(countOn(days, LocalDate.of(2026, 10, 25))).isEqualTo(2);
        assertThat(countOn(days, LocalDate.of(2026, 10, 26))).isEqualTo(1);
    }

    private static DeployRun at(long id, String startedAt) {
        return new DeployRun(id, new Deploy("sha" + id, "", Instant.parse(startedAt), Duration.ZERO,
                DeployOutcome.SUCCEEDED, null, null, "kson-portfolio-api"));
    }
}
