package nu.kson.portfolio.application.project.port.in;

import nu.kson.portfolio.domain.project.RepoSuggestion;

public interface SuggestFromGitHubUseCase {
    /**
     * Form values for a new project, read from a GitHub repository.
     * Throws {@code DomainValidationException} for a link that is not a GitHub repository,
     * {@code RepoNotFoundException} when GitHub does not know it (or it is private), and
     * {@code RepoInfoUnavailableException} when GitHub cannot be reached.
     */
    RepoSuggestion suggestFromGitHub(String repoUrl);
}
