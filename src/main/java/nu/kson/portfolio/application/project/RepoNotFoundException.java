package nu.kson.portfolio.application.project;

import nu.kson.portfolio.domain.project.GitHubRepoRef;

public class RepoNotFoundException extends RuntimeException {
    public RepoNotFoundException(GitHubRepoRef ref) {
        super("GitHub repository not found or private: " + ref);
    }
}
