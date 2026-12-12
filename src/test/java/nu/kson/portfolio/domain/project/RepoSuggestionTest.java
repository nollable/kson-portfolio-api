package nu.kson.portfolio.domain.project;

import org.junit.jupiter.api.Test;

import java.net.URI;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class RepoSuggestionTest {

    private static final GitHubRepoRef REF = new GitHubRepoRef("nollable", "kson-portfolio-api");

    @Test
    void suggestsFormValuesFromTheRepository() {
        RepoInfo info = new RepoInfo(REF, "  Min portfolio:\n Spring Boot och React  ",
                URI.create("https://kson.nu"), List.of("Java", "TypeScript", "CSS"));

        RepoSuggestion s = RepoSuggestion.from(info);

        assertThat(s.title()).isEqualTo("Kson portfolio api");
        assertThat(s.slug()).isEqualTo("kson-portfolio-api");
        assertThat(s.summary()).isEqualTo("Min portfolio: Spring Boot och React");
        assertThat(s.techStack()).containsExactly("Java", "TypeScript", "CSS");
        assertThat(s.repoUrl()).hasToString("https://github.com/nollable/kson-portfolio-api");
        assertThat(s.demoUrl()).hasToString("https://kson.nu");
        assertThat(s.imageUrl()).hasToString("https://opengraph.githubassets.com/1/nollable/kson-portfolio-api");
    }

    @Test
    void leavesOutWhatTheRepositoryLacks() {
        RepoSuggestion s = RepoSuggestion.from(new RepoInfo(REF, null, null, null));

        assertThat(s.summary()).isEmpty();
        assertThat(s.techStack()).isEmpty();
        assertThat(s.demoUrl()).isNull();
    }

    @Test
    void ignoresAHomepageThatIsNotHttps() {
        RepoSuggestion s = RepoSuggestion.from(new RepoInfo(REF, null, URI.create("http://kson.nu"), List.of()));

        assertThat(s.demoUrl()).isNull();
    }

    @Test
    void titleSplitsOnHyphensUnderscoresAndDots() {
        assertThat(RepoSuggestion.title("my_cool.app")).isEqualTo("My cool app");
        assertThat(RepoSuggestion.title("WigellRental")).isEqualTo("WigellRental");
        assertThat(RepoSuggestion.title("---")).isEqualTo("---");
    }

    @Test
    void slugIsLowerCaseWithSingleHyphens() {
        assertThat(RepoSuggestion.slug("WigellRental")).isEqualTo("wigellrental");
        assertThat(RepoSuggestion.slug("kson.nu")).isEqualTo("kson-nu");
        assertThat(RepoSuggestion.slug("__My__Repo__")).isEqualTo("my-repo");
        assertThat(RepoSuggestion.slug("ab")).isNull();
        assertThat(RepoSuggestion.slug("a".repeat(59) + "-b")).hasSize(59).doesNotEndWith("-");
    }

    @Test
    void summaryIsCutAtThreeHundredCharacters() {
        String summary = RepoSuggestion.summary("x".repeat(400));

        assertThat(summary).hasSize(300).endsWith("...");
    }

    @Test
    void techStackKeepsTenDistinctLanguagesThatFit() {
        List<String> languages = List.of("Java", "Java", "A very long language name over thirty chars",
                "L1", "L2", "L3", "L4", "L5", "L6", "L7", "L8", "L9", "L10");

        assertThat(RepoSuggestion.techStack(languages))
                .containsExactly("Java", "L1", "L2", "L3", "L4", "L5", "L6", "L7", "L8", "L9");
    }
}
