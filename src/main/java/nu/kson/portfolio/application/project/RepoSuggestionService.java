package nu.kson.portfolio.application.project;

import nu.kson.portfolio.application.project.port.in.SuggestFromGitHubUseCase;
import nu.kson.portfolio.application.project.port.out.RepoInfoReader;
import nu.kson.portfolio.domain.project.GitHubRepoRef;
import nu.kson.portfolio.domain.project.RepoInfo;
import nu.kson.portfolio.domain.project.RepoSuggestion;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Reads the repository from GitHub and turns it into form values. Answers are cached for {@code cacheTtl},
 * so pressing the button again does not spend another request of GitHub's 60 an hour.
 * Misses (unknown repository, GitHub down) are not cached.
 */
public class RepoSuggestionService implements SuggestFromGitHubUseCase {

    /** Cleared when full, so the cache can never grow without bound. */
    static final int MAX_CACHED = 100;

    private final RepoInfoReader reader;
    private final Clock clock;
    private final Duration cacheTtl;
    /** Keyed by owner/name in lower case: GitHub names are case-insensitive. */
    private final Map<String, Cached> cache = new ConcurrentHashMap<>();

    private record Cached(RepoInfo info, Instant fetchedAt) {
    }

    public RepoSuggestionService(RepoInfoReader reader, Clock clock, Duration cacheTtl) {
        this.reader = reader;
        this.clock = clock;
        this.cacheTtl = cacheTtl;
    }

    @Override
    public RepoSuggestion suggestFromGitHub(String repoUrl) {
        GitHubRepoRef ref = GitHubRepoRef.parse(repoUrl);
        String key = ref.toString().toLowerCase(Locale.ROOT);
        Instant now = clock.instant();
        Cached cached = cache.get(key);
        if (cached != null && cached.fetchedAt().plus(cacheTtl).isAfter(now)) {
            return RepoSuggestion.from(cached.info());
        }
        RepoInfo info = reader.read(ref).orElseThrow(() -> new RepoNotFoundException(ref));
        if (cache.size() >= MAX_CACHED) {
            cache.clear();
        }
        cache.put(key, new Cached(info, now));
        return RepoSuggestion.from(info);
    }

}
