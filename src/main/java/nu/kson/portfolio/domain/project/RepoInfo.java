package nu.kson.portfolio.domain.project;

import java.net.URI;
import java.util.List;

/**
 * What GitHub knows about a repository.
 *
 * @param description may be null
 * @param homepage    the repository's website, may be null
 * @param languages   most used first
 */
public record RepoInfo(GitHubRepoRef ref, String description, URI homepage, List<String> languages) {

    public RepoInfo {
        if (ref == null) {
            throw new IllegalArgumentException("ref must not be null");
        }
        languages = languages == null ? List.of() : List.copyOf(languages);
    }
}
