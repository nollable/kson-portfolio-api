package nu.kson.portfolio.adapter.out.github;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.List;

/** Part of GET /repos/{owner}/{repo}/actions/runs/{id}/jobs: which step failed. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record GitHubJobsResponse(List<Job> jobs) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Job(String name, String conclusion, List<Step> steps) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Step(String name, String conclusion) {
    }
}
