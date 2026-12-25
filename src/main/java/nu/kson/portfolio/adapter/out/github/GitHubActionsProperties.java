package nu.kson.portfolio.adapter.out.github;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.net.URI;
import java.time.Duration;

/**
 * @param owner    GitHub user or organisation, e.g. nollable
 * @param repo     repository name
 * @param workflow workflow file name, e.g. deploy.yml
 * @param branch   only runs on this branch; blank means all branches
 * @param count    how many runs to read, 1 to 100 (the most GitHub returns per page)
 * @param token    optional token; without one GitHub allows 60 requests an hour per IP
 */
@ConfigurationProperties("deploys.github")
public record GitHubActionsProperties(URI baseUrl, String owner, String repo, String workflow, String branch,
                                      Integer count, String token, Duration timeout) {

    public GitHubActionsProperties {
        baseUrl = baseUrl == null ? URI.create("https://api.github.com") : baseUrl;
        count = count == null ? 8 : Math.max(1, Math.min(100, count));
        timeout = timeout == null ? Duration.ofSeconds(3) : timeout;
    }
}
