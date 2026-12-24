package nu.kson.portfolio.adapter.out.github;

import com.github.tomakehurst.wiremock.WireMockServer;
import nu.kson.portfolio.application.deploy.port.out.DeployReadException;
import nu.kson.portfolio.domain.deploy.Deploy;
import nu.kson.portfolio.domain.deploy.DeployOutcome;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.time.Duration;
import java.time.Instant;
import java.util.List;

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
                URI.create("http://localhost:" + wireMock.port()), "nollable", repo, "ci.yml", "main",
                8, token, Duration.ofMillis(500)));
    }

    private GitHubActionsDeployReader reader() {
        return reader("kson-portfolio-api", null);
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

        assertThat(reader().readLatest()).extracting(Deploy::message)
                .containsExactly("Frontend-imagen byggs utan QEMU-emulering");
    }

    @Test
    void keepsMergeTitleWhenCommitHasNoBody() {
        stubMergeRun("Merge pull request #30 from nollable/fix/frontend-bygge");

        assertThat(reader().readLatest()).extracting(Deploy::message)
                .containsExactly("Merge pull request #30 from nollable/fix/frontend-bygge");
    }

    private void stubRunsAndJobs() {
        wireMock.stubFor(get(urlPathEqualTo(RUNS_PATH)).willReturn(okJson(RUNS)));
        wireMock.stubFor(get(urlPathEqualTo(JOBS_PATH)).willReturn(okJson(JOBS)));
    }

    @Test
    void mapsASuccessfulRun() {
        stubRunsAndJobs();
        Deploy deploy = reader().readLatest().get(2);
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
        List<Deploy> deploys = reader().readLatest();
        assertThat(deploys).extracting(Deploy::shortSha).containsExactly("f3a6c05", "b8e21f3", "0c9d4a8");
    }

    @Test
    void aRunThatIsNotCompletedIsRunning() {
        stubRunsAndJobs();
        assertThat(reader().readLatest().get(0).outcome()).isEqualTo(DeployOutcome.RUNNING);
    }

    @Test
    void aFailedRunGetsTheNameOfTheFailedStep() {
        stubRunsAndJobs();
        Deploy deploy = reader().readLatest().get(1);
        assertThat(deploy.outcome()).isEqualTo(DeployOutcome.FAILED);
        assertThat(deploy.failedStep()).isEqualTo("Build and test");
    }

    @Test
    void looksUpTheFailedStepOnlyOncePerRun() {
        stubRunsAndJobs();
        GitHubActionsDeployReader reader = reader();
        reader.readLatest();
        reader.readLatest();
        wireMock.verify(1, getRequestedFor(urlPathEqualTo(JOBS_PATH)));
    }

    @Test
    void aFailedJobLookupGivesNoStepAndIsTriedAgain() {
        wireMock.stubFor(get(urlPathEqualTo(RUNS_PATH)).willReturn(okJson(RUNS)));
        wireMock.stubFor(get(urlPathEqualTo(JOBS_PATH)).willReturn(serverError()));
        GitHubActionsDeployReader reader = reader();
        assertThat(reader.readLatest().get(1).failedStep()).isNull();
        reader.readLatest();
        wireMock.verify(2, getRequestedFor(urlPathEqualTo(JOBS_PATH)));
    }

    @Test
    void asksForTheBranchAndTheCount() {
        stubRunsAndJobs();
        reader().readLatest();
        wireMock.verify(getRequestedFor(urlPathEqualTo(RUNS_PATH))
                .withQueryParam("branch", equalTo("main"))
                .withQueryParam("per_page", equalTo("8"))
                .withHeader("User-Agent", equalTo("kson-portfolio-api")));
    }

    @Test
    void sendsTheTokenWhenOneIsConfigured() {
        stubRunsAndJobs();
        reader("kson-portfolio-api", "secret").readLatest();
        wireMock.verify(getRequestedFor(urlPathEqualTo(RUNS_PATH)).withHeader("Authorization", equalTo("Bearer secret")));
    }

    @Test
    void anErrorFromGitHubIsADeployReadException() {
        wireMock.stubFor(get(urlPathEqualTo(RUNS_PATH)).willReturn(aResponse().withStatus(403)));
        assertThatThrownBy(() -> reader().readLatest()).isInstanceOf(DeployReadException.class);
    }

    @Test
    void isDisabledWithoutARepo() {
        assertThat(reader("", null).enabled()).isFalse();
        assertThat(reader().enabled()).isTrue();
    }
}
