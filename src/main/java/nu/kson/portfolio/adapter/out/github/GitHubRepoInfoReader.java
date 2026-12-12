package nu.kson.portfolio.adapter.out.github;

import nu.kson.portfolio.application.project.port.out.RepoInfoReader;
import nu.kson.portfolio.application.project.port.out.RepoInfoUnavailableException;
import nu.kson.portfolio.domain.project.GitHubRepoRef;
import nu.kson.portfolio.domain.project.RepoInfo;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.net.URI;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Reads a public repository and its languages from the GitHub REST API: two requests per lookup.
 * GitHub lists languages with the most used first, and the order is kept.
 */
@Component
public class GitHubRepoInfoReader implements RepoInfoReader {

    private static final ParameterizedTypeReference<LinkedHashMap<String, Long>> LANGUAGES =
            new ParameterizedTypeReference<>() {
            };

    private final RestClient restClient;

    public GitHubRepoInfoReader(GitHubRepoProperties properties) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(properties.timeout());
        factory.setReadTimeout(properties.timeout());
        RestClient.Builder builder = RestClient.builder()
                .baseUrl(String.valueOf(properties.baseUrl()))
                .requestFactory(factory)
                .defaultHeader("Accept", "application/vnd.github+json")
                .defaultHeader("X-GitHub-Api-Version", "2022-11-28")
                .defaultHeader("User-Agent", "kson-portfolio-api"); // GitHub rejects requests without one
        if (properties.token() != null && !properties.token().isBlank()) {
            builder.defaultHeader("Authorization", "Bearer " + properties.token());
        }
        this.restClient = builder.build();
    }

    @Override
    public Optional<RepoInfo> read(GitHubRepoRef ref) {
        try {
            GitHubRepoResponse repo = restClient.get()
                    .uri("/repos/{owner}/{repo}", ref.owner(), ref.name())
                    .retrieve()
                    .body(GitHubRepoResponse.class);
            if (repo == null) {
                return Optional.empty();
            }
            Map<String, Long> languages = restClient.get()
                    .uri("/repos/{owner}/{repo}/languages", ref.owner(), ref.name())
                    .retrieve()
                    .body(LANGUAGES);
            // The name GitHub answers with has the right case, also when the link was typed differently.
            GitHubRepoRef canonical = repo.name() == null ? ref : new GitHubRepoRef(ref.owner(), repo.name());
            return Optional.of(new RepoInfo(canonical, repo.description(), homepage(repo.homepage()),
                    languages == null ? List.of() : new ArrayList<>(languages.keySet())));
        } catch (HttpClientErrorException.NotFound e) {
            return Optional.empty();
        } catch (RestClientException e) {
            throw new RepoInfoUnavailableException("Could not read " + ref + " from GitHub", e);
        }
    }

    /** Blank, or not a valid URL, means no homepage. */
    private static URI homepage(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return URI.create(value.trim());
        } catch (IllegalArgumentException e) {
            return null;
        }
    }
}
