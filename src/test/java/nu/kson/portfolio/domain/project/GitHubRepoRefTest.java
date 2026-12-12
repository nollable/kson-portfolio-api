package nu.kson.portfolio.domain.project;

import nu.kson.portfolio.domain.DomainValidationException;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class GitHubRepoRefTest {

    @ParameterizedTest
    @ValueSource(strings = {
            "https://github.com/nollable/kson-portfolio-api",
            "https://github.com/nollable/kson-portfolio-api/",
            "https://github.com/nollable/kson-portfolio-api.git",
            "https://github.com/nollable/kson-portfolio-api/tree/main/frontend",
            "https://www.github.com/nollable/kson-portfolio-api?tab=readme",
            "  https://github.com/nollable/kson-portfolio-api  "})
    void parsesTheLinksYouCopyFromTheBrowser(String url) {
        GitHubRepoRef ref = GitHubRepoRef.parse(url);

        assertThat(ref.owner()).isEqualTo("nollable");
        assertThat(ref.name()).isEqualTo("kson-portfolio-api");
        assertThat(ref.htmlUrl()).hasToString("https://github.com/nollable/kson-portfolio-api");
        assertThat(ref).hasToString("nollable/kson-portfolio-api");
    }

    @Test
    void keepsDotsInTheName() {
        assertThat(GitHubRepoRef.parse("https://github.com/nollable/kson.nu").name()).isEqualTo("kson.nu");
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "http://github.com/nollable/repo",
            "https://gitlab.com/nollable/repo",
            "https://github.com/nollable",
            "https://github.com.evil.example/nollable/repo",
            "github.com/nollable/repo",
            "https://github.com/-bad/repo",
            "https://github.com/nollable/.."})
    void rejectsLinksThatAreNotAGitHubRepository(String url) {
        assertThatThrownBy(() -> GitHubRepoRef.parse(url))
                .isInstanceOf(DomainValidationException.class)
                .extracting("field").isEqualTo("repoUrl");
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = "   ")
    void requiresALink(String url) {
        assertThatThrownBy(() -> GitHubRepoRef.parse(url))
                .isInstanceOf(DomainValidationException.class)
                .hasMessage("GitHub link is required");
    }
}
