package nu.kson.portfolio.application.project.port.out;

import nu.kson.portfolio.domain.project.GitHubRepoRef;
import nu.kson.portfolio.domain.project.RepoInfo;

import java.util.Optional;

public interface RepoInfoReader {
    /** Empty when the repository does not exist or is private. Throws {@link RepoInfoUnavailableException} on other failures. */
    Optional<RepoInfo> read(GitHubRepoRef ref);
}
