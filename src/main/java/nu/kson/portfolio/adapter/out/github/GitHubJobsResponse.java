package nu.kson.portfolio.adapter.out.github;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.List;

/** Part of GET /repos/{owner}/{repo}/actions/runs/{id}/jobs: which step failed, and when the jobs ran. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record GitHubJobsResponse(List<Job> jobs) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Job(String name, String conclusion, List<Step> steps, String started_at, String completed_at) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Step(String name, String conclusion) {
    }
}
