package nu.kson.portfolio.adapter.out.github;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.List;

/**
 * Part of GET /repos/{owner}/{repo}/actions/workflows/{workflow}/runs. Snake_case names match the JSON on purpose.
 * Timestamps stay strings and are parsed in the reader, so the mapping does not depend on Jackson's java.time setup.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record GitHubRunsResponse(List<Run> workflow_runs) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Run(long id, String head_sha, String display_title, String status, String conclusion,
                      String run_started_at, String created_at, String updated_at, String html_url,
                      HeadCommit head_commit, String event) {
    }

    /** @param message the whole commit message: for a merged pull request the title is in the body */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record HeadCommit(String message) {
    }
}
