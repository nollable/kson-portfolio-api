package nu.kson.portfolio.adapter.out.github;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.net.URI;
import java.time.Duration;
import java.util.List;

/**
 * @param repositories the repositories whose deploys are shown, each with the workflow that deploys it
 * @param token        optional token; without one GitHub allows 60 requests an hour per IP
 */
@ConfigurationProperties("deploys.github")
public record GitHubActionsProperties(URI baseUrl, List<Repository> repositories, String token, Duration timeout) {

    public GitHubActionsProperties {
        baseUrl = baseUrl == null ? URI.create("https://api.github.com") : baseUrl;
        repositories = repositories == null ? List.of() : List.copyOf(repositories);
        timeout = timeout == null ? Duration.ofSeconds(3) : timeout;
    }

    /**
     * @param owner    GitHub user or organisation, e.g. nollable
     * @param repo     repository name, which must be unique in the list
     * @param workflow workflow file name, e.g. deploy.yml
     * @param branch   only runs on this branch; blank means all branches
     * @param testsJob name of the job that tests, or of the job that calls a workflow with several test jobs.
     *                 Several names are separated by commas
     * @param buildJob the same for the job that builds
     */
    public record Repository(String owner, String repo, String workflow, String branch, String testsJob, String buildJob) {

        public Repository {
            testsJob = testsJob == null || testsJob.isBlank() ? "tests" : testsJob;
            buildJob = buildJob == null || buildJob.isBlank() ? "images" : buildJob;
        }
    }
}
