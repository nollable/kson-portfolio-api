package nu.kson.portfolio.adapter.out.github;

import nu.kson.portfolio.application.deploy.port.out.DeployReadException;
import nu.kson.portfolio.application.deploy.port.out.DeployReader;
import nu.kson.portfolio.domain.deploy.Deploy;
import nu.kson.portfolio.domain.deploy.DeployDetails;
import nu.kson.portfolio.domain.deploy.DeployOutcome;
import nu.kson.portfolio.domain.deploy.DeployRun;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.Duration;
import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/** Reads the runs and jobs of the deploy workflows from the GitHub Actions REST API. */
@Component
public class GitHubActionsDeployReader implements DeployReader {

    /** The most GitHub returns per page. */
    static final int PAGE_SIZE = 100;

    private final GitHubActionsProperties properties;
    private final RestClient restClient;

    public GitHubActionsDeployReader(GitHubActionsProperties properties) {
        this.properties = properties;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(properties.timeout());
        factory.setReadTimeout(properties.timeout());
        RestClient.Builder builder = RestClient.builder()
                .baseUrl(String.valueOf(properties.baseUrl()))
                .requestFactory(factory)
                .defaultHeader("Accept", "application/vnd.github+json")
                .defaultHeader("X-GitHub-Api-Version", "2022-11-28")
                .defaultHeader("User-Agent", "kson-portfolio-api"); // GitHub rejects requests without one
        if (notBlank(properties.token())) {
            builder.defaultHeader("Authorization", "Bearer " + properties.token());
        }
        this.restClient = builder.build();
    }

    /** Disabled without a repository that has owner, repo and workflow. */
    @Override
    public boolean enabled() {
        return !repos().isEmpty();
    }

    @Override
    public List<String> repos() {
        return properties.repositories().stream()
                .filter(r -> notBlank(r.owner()) && notBlank(r.repo()) && notBlank(r.workflow()))
                .map(GitHubActionsProperties.Repository::repo)
                .toList();
    }

    private GitHubActionsProperties.Repository repository(String repo) {
        return properties.repositories().stream().filter(r -> repo.equals(r.repo())).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Unknown repository " + repo));
    }

    @Override
    public Page readRuns(String repo, Instant from, Instant to, int page) {
        GitHubActionsProperties.Repository repository = repository(repo);
        Map<String, Object> vars = new HashMap<>();
        vars.put("owner", repository.owner());
        vars.put("repo", repository.repo());
        vars.put("workflow", repository.workflow());
        vars.put("count", PAGE_SIZE);
        vars.put("page", page);
        Instant first = from.truncatedTo(ChronoUnit.SECONDS);
        vars.put("created", to == null ? ">=" + first : first + ".." + to.truncatedTo(ChronoUnit.SECONDS));
        String uri = "/repos/{owner}/{repo}/actions/workflows/{workflow}/runs"
                + "?per_page={count}&page={page}&created={created}&exclude_pull_requests=true";
        if (notBlank(repository.branch())) {
            vars.put("branch", repository.branch());
            uri += "&branch={branch}";
        }

        GitHubRunsResponse response;
        try {
            response = restClient.get().uri(uri, vars).retrieve().body(GitHubRunsResponse.class);
        } catch (RestClientException e) {
            throw new DeployReadException("Failed to read workflow runs from GitHub", e);
        }
        if (response == null || response.workflow_runs() == null) {
            return new Page(List.of(), false, 0);
        }
        List<DeployRun> result = new ArrayList<>();
        for (GitHubRunsResponse.Run run : response.workflow_runs()) {
            // A run for a pull request only tests. The branch filter is on where it comes from, so one from main gets through.
            if ("pull_request".equals(run.event())) {
                continue;
            }
            Deploy deploy = toDeploy(run, repository.repo());
            if (deploy != null) {
                result.add(new DeployRun(run.id(), deploy));
            }
        }
        int found = response.workflow_runs().size();
        return new Page(result, found >= PAGE_SIZE, found);
    }

    /** Null when the run lacks what the timeline needs (no SHA or no start time). */
    private static Deploy toDeploy(GitHubRunsResponse.Run run, String repo) {
        Instant startedAt = parse(run.run_started_at());
        if (startedAt == null) {
            startedAt = parse(run.created_at());
        }
        if (run.head_sha() == null || startedAt == null) {
            return null;
        }
        Instant updatedAt = parse(run.updated_at());
        Duration duration = updatedAt == null ? Duration.ZERO : Duration.between(startedAt, updatedAt);
        DeployOutcome outcome = outcome(run.status(), run.conclusion());
        return new Deploy(run.head_sha(), title(run), startedAt, duration, outcome, null, run.html_url(), repo);
    }

    /** "Merge pull request #30 from ..." says little, so a merge shows the pull request title from the commit body instead. */
    private static String title(GitHubRunsResponse.Run run) {
        String title = run.display_title();
        if (title == null || !title.startsWith("Merge pull request #")
                || run.head_commit() == null || run.head_commit().message() == null) {
            return title;
        }
        return run.head_commit().message().lines()
                .skip(1)
                .map(String::strip)
                .filter(line -> !line.isEmpty())
                .findFirst()
                .orElse(title);
    }

    static DeployOutcome outcome(String status, String conclusion) {
        if (!"completed".equals(status)) {
            return DeployOutcome.RUNNING;
        }
        if ("success".equals(conclusion)) {
            return DeployOutcome.SUCCEEDED;
        }
        if ("cancelled".equals(conclusion) || "skipped".equals(conclusion)) {
            return DeployOutcome.CANCELLED;
        }
        return DeployOutcome.FAILED;
    }

    @Override
    public DeployDetails readDetails(String repo, long runId) {
        GitHubActionsProperties.Repository repository = repository(repo);
        GitHubJobsResponse response;
        try {
            response = restClient.get()
                    .uri("/repos/{owner}/{repo}/actions/runs/{id}/jobs?per_page={count}",
                            repository.owner(), repository.repo(), runId, PAGE_SIZE)
                    .retrieve()
                    .body(GitHubJobsResponse.class);
        } catch (HttpClientErrorException.NotFound e) {
            return new DeployDetails(null, null, null); // the run is gone, so asking again would not help
        } catch (RestClientException e) {
            throw new DeployReadException("Failed to read the jobs of a run from GitHub", e);
        }
        if (response == null || response.jobs() == null) {
            return new DeployDetails(null, null, null);
        }
        return new DeployDetails(failedStep(response.jobs()), span(response.jobs(), repository.testsJob()),
                span(response.jobs(), repository.buildJob()));
    }

    /** The first failed step of the first job that has one, else the first failed job. */
    private static String failedStep(List<GitHubJobsResponse.Job> jobs) {
        for (GitHubJobsResponse.Job job : jobs) {
            if (job.steps() == null) {
                continue;
            }
            for (GitHubJobsResponse.Step step : job.steps()) {
                if ("failure".equals(step.conclusion()) && notBlank(step.name())) {
                    return step.name();
                }
            }
        }
        for (GitHubJobsResponse.Job job : jobs) {
            if ("failure".equals(job.conclusion()) && notBlank(job.name())) {
                return job.name();
            }
        }
        return null;
    }

    /**
     * From when the first of the jobs started to when the last one was done, since they run at the same time. Jobs with
     * one of the names (comma separated), or of a matrix ("name (x)") or a called workflow ("name / x"). Null when none
     * of them ran.
     */
    private static Duration span(List<GitHubJobsResponse.Job> jobs, String names) {
        List<String> wanted = Arrays.stream(names.split(",")).map(String::strip).filter(name -> !name.isEmpty()).toList();
        List<GitHubJobsResponse.Job> ran = jobs.stream()
                .filter(job -> job.name() != null && wanted.stream()
                        .anyMatch(name -> job.name().equals(name) || job.name().startsWith(name + " ")))
                .filter(job -> !"skipped".equals(job.conclusion()))
                .toList();
        Instant first = ran.stream().map(job -> parse(job.started_at())).filter(Objects::nonNull)
                .min(Instant::compareTo).orElse(null);
        boolean allDone = ran.stream().allMatch(job -> parse(job.completed_at()) != null);
        Instant last = ran.stream().map(job -> parse(job.completed_at())).filter(Objects::nonNull)
                .max(Instant::compareTo).orElse(null);
        if (first == null || last == null || !allDone || last.isBefore(first)) {
            return null;
        }
        return Duration.between(first, last);
    }

    private static Instant parse(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return Instant.parse(value);
        } catch (DateTimeParseException e) {
            return null;
        }
    }

    private static boolean notBlank(String value) {
        return value != null && !value.isBlank();
    }
}
