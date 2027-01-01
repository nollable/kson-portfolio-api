package nu.kson.portfolio.adapter.out.github;

import nu.kson.portfolio.application.deploy.port.out.DeployReadException;
import nu.kson.portfolio.application.deploy.port.out.DeployReader;
import nu.kson.portfolio.domain.deploy.Deploy;
import nu.kson.portfolio.domain.deploy.DeployOutcome;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.Duration;
import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Reads the latest runs of one workflow from the GitHub Actions REST API.
 *
 * <p>For a failed run the failing step is looked up with one extra request. A finished run never
 * changes, so that answer is cached per run id for as long as the application runs. A failed
 * lookup is not cached and is tried again next time.</p>
 */
@Component
public class GitHubActionsDeployReader implements DeployReader {

    private static final Logger log = LoggerFactory.getLogger(GitHubActionsDeployReader.class);

    /** Enough for the runs on the timeline many times over. Cleared when full, so it can never grow without bound. */
    static final int MAX_CACHED_STEPS = 200;

    private final GitHubActionsProperties properties;
    private final RestClient restClient;
    private final Map<Long, Optional<String>> failedSteps = new ConcurrentHashMap<>();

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

    /** Disabled when owner, repo or workflow is missing. */
    @Override
    public boolean enabled() {
        return notBlank(properties.owner()) && notBlank(properties.repo()) && notBlank(properties.workflow());
    }

    @Override
    public List<Deploy> readLatest() {
        Map<String, Object> vars = new HashMap<>();
        vars.put("owner", properties.owner());
        vars.put("repo", properties.repo());
        vars.put("workflow", properties.workflow());
        vars.put("count", properties.count());
        String uri = "/repos/{owner}/{repo}/actions/workflows/{workflow}/runs?per_page={count}&exclude_pull_requests=true";
        if (notBlank(properties.branch())) {
            vars.put("branch", properties.branch());
            uri += "&branch={branch}";
        }

        GitHubRunsResponse response;
        try {
            response = restClient.get().uri(uri, vars).retrieve().body(GitHubRunsResponse.class);
        } catch (RestClientException e) {
            throw new DeployReadException("Failed to read workflow runs from GitHub", e);
        }
        if (response == null || response.workflow_runs() == null) {
            return List.of();
        }
        List<Deploy> result = new ArrayList<>();
        for (GitHubRunsResponse.Run run : response.workflow_runs()) {
            Deploy deploy = toDeploy(run);
            if (deploy != null) {
                result.add(deploy);
            }
        }
        return result;
    }

    /** Null when the run lacks what the timeline needs (no SHA or no start time). */
    private Deploy toDeploy(GitHubRunsResponse.Run run) {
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
        String failedStep = outcome == DeployOutcome.FAILED ? failedStep(run.id()) : null;
        return new Deploy(run.head_sha(), title(run), startedAt, duration, outcome, failedStep, run.html_url(), properties.repo());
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

    private String failedStep(long runId) {
        if (failedSteps.size() >= MAX_CACHED_STEPS) {
            failedSteps.clear();
        }
        // computeIfAbsent stores nothing when lookup returns null, so a failed lookup is retried next time.
        Optional<String> step = failedSteps.computeIfAbsent(runId, this::lookupFailedStep);
        return step == null ? null : step.orElse(null);
    }

    /** The first failed step of the first job that has one, else the first failed job. Null when GitHub did not answer. */
    private Optional<String> lookupFailedStep(Long runId) {
        GitHubJobsResponse response;
        try {
            response = restClient.get()
                    .uri("/repos/{owner}/{repo}/actions/runs/{id}/jobs", properties.owner(), properties.repo(), runId)
                    .retrieve()
                    .body(GitHubJobsResponse.class);
        } catch (RestClientException e) {
            log.debug("Could not read jobs for run {}: {}", runId, e.getMessage());
            return null;
        }
        if (response == null || response.jobs() == null) {
            return Optional.empty();
        }
        for (GitHubJobsResponse.Job job : response.jobs()) {
            if (job.steps() == null) {
                continue;
            }
            for (GitHubJobsResponse.Step step : job.steps()) {
                if ("failure".equals(step.conclusion()) && notBlank(step.name())) {
                    return Optional.of(step.name());
                }
            }
        }
        for (GitHubJobsResponse.Job job : response.jobs()) {
            if ("failure".equals(job.conclusion()) && notBlank(job.name())) {
                return Optional.of(job.name());
            }
        }
        return Optional.empty();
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
