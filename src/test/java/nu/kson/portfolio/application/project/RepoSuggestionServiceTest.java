package nu.kson.portfolio.application.project;

import nu.kson.portfolio.application.project.port.out.RepoInfoReader;
import nu.kson.portfolio.application.project.port.out.RepoInfoUnavailableException;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.project.GitHubRepoRef;
import nu.kson.portfolio.domain.project.RepoInfo;
import nu.kson.portfolio.domain.project.RepoSuggestion;
import nu.kson.portfolio.support.MutableClock;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class RepoSuggestionServiceTest {

    private static final String URL = "https://github.com/nollable/kson-portfolio-api";

    /** Answers with a fixed repository and counts the calls. */
    private static final class FakeReader implements RepoInfoReader {
        int calls;
        boolean found = true;
        RuntimeException failure;

        @Override
        public Optional<RepoInfo> read(GitHubRepoRef ref) {
            calls++;
            if (failure != null) {
                throw failure;
            }
            return found ? Optional.of(new RepoInfo(ref, "Portfolio", null, List.of("Java"))) : Optional.empty();
        }
    }

    private FakeReader reader;
    private MutableClock clock;
    private RepoSuggestionService service;

    @BeforeEach
    void setUp() {
        reader = new FakeReader();
        clock = new MutableClock(Instant.parse("2026-12-12T18:00:00Z"));
        service = new RepoSuggestionService(reader, clock, Duration.ofMinutes(10));
    }

    @Test
    void suggestsValuesFromTheRepository() {
        RepoSuggestion s = service.suggestFromGitHub(URL);

        assertThat(s.slug()).isEqualTo("kson-portfolio-api");
        assertThat(s.summary()).isEqualTo("Portfolio");
        assertThat(s.techStack()).containsExactly("Java");
    }

    @Test
    void reusesTheAnswerWithinTheCacheTime() {
        service.suggestFromGitHub(URL);
        clock.advance(Duration.ofMinutes(9));
        service.suggestFromGitHub("https://github.com/Nollable/KSON-portfolio-api/");

        assertThat(reader.calls).isEqualTo(1);
    }

    @Test
    void asksGitHubAgainWhenTheCacheTimeHasPassed() {
        service.suggestFromGitHub(URL);
        clock.advance(Duration.ofMinutes(10));
        service.suggestFromGitHub(URL);

        assertThat(reader.calls).isEqualTo(2);
    }

    @Test
    void unknownRepositoryThrowsAndIsNotCached() {
        reader.found = false;

        assertThatThrownBy(() -> service.suggestFromGitHub(URL))
                .isInstanceOf(RepoNotFoundException.class)
                .hasMessage("GitHub repository not found or private: nollable/kson-portfolio-api");

        reader.found = true;
        service.suggestFromGitHub(URL);
        assertThat(reader.calls).isEqualTo(2);
    }

    @Test
    void gitHubFailurePassesThrough() {
        reader.failure = new RepoInfoUnavailableException("down", null);

        assertThatThrownBy(() -> service.suggestFromGitHub(URL)).isSameAs(reader.failure);
    }

    @Test
    void invalidLinkNeverReachesGitHub() {
        assertThatThrownBy(() -> service.suggestFromGitHub("https://gitlab.com/a/b"))
                .isInstanceOf(DomainValidationException.class);
        assertThat(reader.calls).isZero();
    }
}
