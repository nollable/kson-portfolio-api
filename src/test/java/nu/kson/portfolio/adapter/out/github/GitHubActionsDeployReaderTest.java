package nu.kson.portfolio.adapter.out.github;

import com.github.tomakehurst.wiremock.WireMockServer;
import nu.kson.portfolio.application.deploy.port.out.DeployReadException;
import nu.kson.portfolio.application.deploy.port.out.DeployReader;
import nu.kson.portfolio.domain.deploy.Deploy;
import nu.kson.portfolio.domain.deploy.DeployDetails;
import nu.kson.portfolio.domain.deploy.DeployOutcome;
import nu.kson.portfolio.domain.deploy.DeployRun;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import static com.github.tomakehurst.wiremock.client.WireMock.*;
import static com.github.tomakehurst.wiremock.core.WireMockConfiguration.options;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class GitHubActionsDeployReaderTest {

    private static final String RUNS_PATH = "/repos/nollable/kson-portfolio-api/actions/workflows/ci.yml/runs";
    private static final String JOBS_PATH = "/repos/nollable/kson-portfolio-api/actions/runs/2/jobs";

    private static final String RUNS = """
            {"total_count":3,"workflow_runs":[
              {"id":3,"head_sha":"f3a6c05aaaaaaa","display_title":"feat: per-maskin statistik","status":"in_progress",
               "conclusion":null,"run_started_at":"2026-12-10T10:00:00Z","created_at":"2026-12-10T09:59:58Z",
               "updated_at":"2026-12-10T10:01:00Z","html_url":"https://github.com/nollable/kson-portfolio-api/actions/runs/3"},
              {"id":2,"head_sha":"b8e21f3bbbbbbb","display_title":"style: pixeletiketter","status":"completed",
               "conclusion":"failure","run_started_at":"2026-12-10T08:00:00Z","created_at":"2026-12-10T08:00:00Z",
               "updated_at":"2026-12-10T08:00:48Z","html_url":"https://github.com/nollable/kson-portfolio-api/actions/runs/2"},
              {"id":1,"head_sha":"0c9d4a8ccccccc","display_title":"feat: React-frontend","status":"completed",
               "conclusion":"success","run_started_at":"2026-12-10T06:00:00Z","created_at":"2026-12-10T06:00:00Z",
               "updated_at":"2026-12-10T06:04:02Z","html_url":"https://github.com/nollable/kson-portfolio-api/actions/runs/1"}
            ]}
            """;

    private static final String JOBS = """
            {"total_count":1,"jobs":[{"name":"verify","conclusion":"failure","steps":[
              {"name":"Set up job","conclusion":"success"},
              {"name":"Build and test","conclusion":"failure"},
              {"name":"Post checkout","conclusion":"skipped"}]}]}
            """;

    private static final Instant FROM = Instant.parse("2026-07-01T00:00:00Z");

    private WireMockServer wireMock;

    @BeforeEach
    void startWireMock() {
        wireMock = new WireMockServer(options().dynamicPort());
        wireMock.start();
    }

    @AfterEach
    void stopWireMock() {
        wireMock.stop();
    }

    private GitHubActionsDeployReader reader(String repo, String token) {
        return new GitHubActionsDeployReader(new GitHubActionsProperties(
                URI.create("http://localhost:" + wireMock.port()),
                List.of(new GitHubActionsProperties.Repository("nollable", repo, "ci.yml", "main", null, null)),
                token, Duration.ofMillis(500)));
    }

    private GitHubActionsDeployReader reader() {
        return reader("kson-portfolio-api", null);
    }

    private List<Deploy> read(GitHubActionsDeployReader reader) {
        return reader.readRuns("kson-portfolio-api", FROM, null, 1).runs().stream().map(DeployRun::deploy).toList();
    }

    private void stubMergeRun(String commitMessage) {
        wireMock.stubFor(get(urlPathEqualTo(RUNS_PATH)).willReturn(okJson("""
                {"total_count":1,"workflow_runs":[
                  {"id":4,"head_sha":"620cdbfaaaaaaa","display_title":"Merge pull request #30 from nollable/fix/frontend-bygge",
                   "status":"completed","conclusion":"success","run_started_at":"2026-12-24T07:23:00Z",
                   "updated_at":"2026-12-24T07:24:10Z","head_commit":{"message":"%s"}}
                ]}
                """.formatted(commitMessage))));
    }

    @Test
    void showsPullRequestTitleForMergeCommit() {
        stubMergeRun("Merge pull request #30 from nollable/fix/frontend-bygge\\n\\nFrontend-imagen byggs utan QEMU-emulering");

        assertThat(read(reader())).extracting(Deploy::message)
                .containsExactly("Frontend-imagen byggs utan QEMU-emulering");
    }

    @Test
    void keepsMergeTitleWhenCommitHasNoBody() {
        stubMergeRun("Merge pull request #30 from nollable/fix/frontend-bygge");

        assertThat(read(reader())).extracting(Deploy::message)
                .containsExactly("Merge pull request #30 from nollable/fix/frontend-bygge");
    }

    private void stubRunsAndJobs() {
        wireMock.stubFor(get(urlPathEqualTo(RUNS_PATH)).willReturn(okJson(RUNS)));
        wireMock.stubFor(get(urlPathEqualTo(JOBS_PATH)).willReturn(okJson(JOBS)));
    }

    private static String run(long id, String event) {
        return """
                {"id":%d,"event":"%s","head_sha":"620cdbfaaaaaaa","display_title":"Main","head_branch":"main",
                 "status":"completed","conclusion":"success","run_started_at":"2026-12-10T06:00:00Z",
                 "updated_at":"2026-12-10T06:01:00Z"}""".formatted(id, event);
    }

    @Test
    void leavesOutRunsForPullRequestsButKeepsPushesAndManualRuns() {
        wireMock.stubFor(get(urlPathEqualTo(RUNS_PATH)).willReturn(okJson("{\"workflow_runs\":["
                + run(1, "push") + "," + run(2, "pull_request") + "," + run(3, "workflow_dispatch") + "]}")));

        assertThat(reader().readRuns("kson-portfolio-api", FROM, null, 1).runs()).extracting(DeployRun::id)
                .containsExactly(1L, 3L);
    }

    @Test
    void aFullPageHasMoreAfterItAlsoWhenRunsAreLeftOut() {
        String runs = IntStream.range(0, 100).mapToObj(i -> run(i, "pull_request")).collect(Collectors.joining(","));
        wireMock.stubFor(get(urlPathEqualTo(RUNS_PATH)).willReturn(okJson("{\"workflow_runs\":[" + runs + "]}")));

        DeployReader.Page page = reader().readRuns("kson-portfolio-api", FROM, null, 1);

        assertThat(page.runs()).isEmpty();
        assertThat(page.more()).isTrue();
        assertThat(page.found()).isEqualTo(100);
    }

    @Test
    void mapsASuccessfulRun() {
        stubRunsAndJobs();
        Deploy deploy = read(reader()).get(2);
        assertThat(deploy.sha()).isEqualTo("0c9d4a8ccccccc");
        assertThat(deploy.message()).isEqualTo("feat: React-frontend");
        assertThat(deploy.startedAt()).isEqualTo(Instant.parse("2026-12-10T06:00:00Z"));
        assertThat(deploy.duration()).isEqualTo(Duration.ofSeconds(242));
        assertThat(deploy.outcome()).isEqualTo(DeployOutcome.SUCCEEDED);
        assertThat(deploy.url()).isEqualTo("https://github.com/nollable/kson-portfolio-api/actions/runs/1");
    }

    @Test
    void keepsTheNewestFirstOrder() {
        stubRunsAndJobs();
        List<Deploy> deploys = read(reader());
        assertThat(deploys).extracting(Deploy::shortSha).containsExactly("f3a6c05", "b8e21f3", "0c9d4a8");
    }

    @Test
    void aRunThatIsNotCompletedIsRunning() {
        stubRunsAndJobs();
        assertThat(read(reader()).get(0).outcome()).isEqualTo(DeployOutcome.RUNNING);
    }

    @Test
    void aFailedRunGetsTheNameOfTheFailedStep() {
        stubRunsAndJobs();
        assertThat(reader().readDetails("kson-portfolio-api", 2).failedStep()).isEqualTo("Build and test");
    }

    @Test
    void theTimesGoFromTheFirstStartToTheLastEndOfTheJobs() {
        wireMock.stubFor(get(urlPathEqualTo(JOBS_PATH)).willReturn(okJson("""
                {"jobs":[
                  {"name":"tests / verify","conclusion":"success","started_at":"2026-12-10T06:00:10Z","completed_at":"2026-12-10T06:01:12Z"},
                  {"name":"tests / frontend","conclusion":"success","started_at":"2026-12-10T06:00:00Z","completed_at":"2026-12-10T06:00:57Z"},
                  {"name":"images (kson-portfolio-api, .)","conclusion":"success","started_at":"2026-12-10T06:01:15Z","completed_at":"2026-12-10T06:01:46Z"},
                  {"name":"images (kson-portfolio-web, frontend)","conclusion":"success","started_at":"2026-12-10T06:01:14Z","completed_at":"2026-12-10T06:02:03Z"}
                ]}
                """)));

        DeployDetails details = reader().readDetails("kson-portfolio-api", 2);

        assertThat(details.tests()).isEqualTo(Duration.ofSeconds(72));
        assertThat(details.build()).isEqualTo(Duration.ofSeconds(49));
    }

    @Test
    void severalJobNamesAreTimedTogether() {
        wireMock.stubFor(get(urlPathEqualTo(JOBS_PATH)).willReturn(okJson("""
                {"jobs":[
                  {"name":"test-backend","conclusion":"success","started_at":"2026-12-10T06:00:05Z","completed_at":"2026-12-10T06:01:30Z"},
                  {"name":"test-frontend","conclusion":"success","started_at":"2026-12-10T06:00:00Z","completed_at":"2026-12-10T06:00:40Z"},
                  {"name":"build (frontend, ./frontend)","conclusion":"success","started_at":"2026-12-10T06:01:35Z","completed_at":"2026-12-10T06:03:00Z"}
                ]}
                """)));
        GitHubActionsDeployReader reader = new GitHubActionsDeployReader(new GitHubActionsProperties(
                URI.create(wireMock.baseUrl()),
                List.of(new GitHubActionsProperties.Repository("nollable", "kson-portfolio-api", "ci.yml", "main",
                        "test-backend, test-frontend", "build")),
                null, null));

        DeployDetails details = reader.readDetails("kson-portfolio-api", 2);

        assertThat(details.tests()).isEqualTo(Duration.ofSeconds(90));
        assertThat(details.build()).isEqualTo(Duration.ofSeconds(85));
    }

    @Test
    void aJobThatWasSkippedHasNoTime() {
        wireMock.stubFor(get(urlPathEqualTo(JOBS_PATH)).willReturn(okJson("""
                {"jobs":[{"name":"images","conclusion":"skipped",
                  "started_at":"2026-12-10T06:00:00Z","completed_at":"2026-12-10T06:00:00Z"}]}
                """)));

        assertThat(reader().readDetails("kson-portfolio-api", 2).build()).isNull();
    }

    @Test
    void jobsThatCannotBeReadAreADeployReadException() {
        wireMock.stubFor(get(urlPathEqualTo(JOBS_PATH)).willReturn(serverError()));
        assertThatThrownBy(() -> reader().readDetails("kson-portfolio-api", 2)).isInstanceOf(DeployReadException.class);
    }

    @Test
    void asksForTheBranchThePageAndTheDates() {
        stubRunsAndJobs();
        reader().readRuns("kson-portfolio-api", FROM, Instant.parse("2026-12-10T00:00:00Z"), 3);
        wireMock.verify(getRequestedFor(urlPathEqualTo(RUNS_PATH))
                .withQueryParam("branch", equalTo("main"))
                .withQueryParam("per_page", equalTo("100"))
                .withQueryParam("page", equalTo("3"))
                .withQueryParam("created", equalTo("2026-07-01T00:00:00Z..2026-12-10T00:00:00Z"))
                .withHeader("User-Agent", equalTo("kson-portfolio-api")));
    }

    @Test
    void asksForEverythingFromADateWithoutAnUpperLimit() {
        stubRunsAndJobs();
        read(reader());
        wireMock.verify(getRequestedFor(urlPathEqualTo(RUNS_PATH))
                .withQueryParam("created", equalTo(">=2026-07-01T00:00:00Z")));
    }

    @Test
    void sendsTheTokenWhenOneIsConfigured() {
        stubRunsAndJobs();
        read(reader("kson-portfolio-api", "secret"));
        wireMock.verify(getRequestedFor(urlPathEqualTo(RUNS_PATH)).withHeader("Authorization", equalTo("Bearer secret")));
    }

    @Test
    void anErrorFromGitHubIsADeployReadException() {
        wireMock.stubFor(get(urlPathEqualTo(RUNS_PATH)).willReturn(aResponse().withStatus(403)));
        assertThatThrownBy(() -> read(reader())).isInstanceOf(DeployReadException.class);
    }

    @Test
    void isDisabledWithoutARepo() {
        assertThat(reader("", null).enabled()).isFalse();
        assertThat(reader().enabled()).isTrue();
    }
}
