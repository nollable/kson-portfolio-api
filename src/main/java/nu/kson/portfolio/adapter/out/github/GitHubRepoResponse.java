package nu.kson.portfolio.adapter.out.github;

/** The fields we use from GET /repos/{owner}/{repo}. Names as in GitHub's JSON. */
public record GitHubRepoResponse(String name, String description, String homepage) {
}
