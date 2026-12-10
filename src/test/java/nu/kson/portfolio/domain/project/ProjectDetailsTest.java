package nu.kson.portfolio.domain.project;

import nu.kson.portfolio.domain.DomainValidationException;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ProjectDetailsTest {

    @Test
    void validInputCreatesDetailsWithTitleAndSummaryTrimmed() {
        ProjectDetails details = new ProjectDetails(
                "  My Project  ",
                "  My Summary  ",
                "Description",
                List.of("Java", "Spring"),
                URI.create("https://github.com/user/repo"),
                URI.create("https://demo.kson.nu"),
                ProjectStatus.ACTIVE,
                true,
                1
        );

        assertThat(details.title()).isEqualTo("My Project");
        assertThat(details.summary()).isEqualTo("My Summary");
    }

    @Test
    void rejectsBlankTitle() {
        assertThatThrownBy(() -> new ProjectDetails(
                "",
                "Summary",
                "Description",
                List.of(),
                null,
                null,
                ProjectStatus.ACTIVE,
                false,
                0
        )).isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "title");
    }

    @Test
    void rejectsTitleOf101Chars() {
        assertThatThrownBy(() -> new ProjectDetails(
                "a".repeat(101),
                "Summary",
                "Description",
                List.of(),
                null,
                null,
                ProjectStatus.ACTIVE,
                false,
                0
        )).isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "title");
    }

    @Test
    void rejectsBlankSummary() {
        assertThatThrownBy(() -> new ProjectDetails(
                "Title",
                "",
                "Description",
                List.of(),
                null,
                null,
                ProjectStatus.ACTIVE,
                false,
                0
        )).isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "summary");
    }

    @Test
    void rejectsSummaryOf301Chars() {
        assertThatThrownBy(() -> new ProjectDetails(
                "Title",
                "a".repeat(301),
                "Description",
                List.of(),
                null,
                null,
                ProjectStatus.ACTIVE,
                false,
                0
        )).isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "summary");
    }

    @Test
    void nullDescriptionBecomesEmptyString() {
        ProjectDetails details = new ProjectDetails(
                "Title",
                "Summary",
                null,
                List.of(),
                null,
                null,
                ProjectStatus.ACTIVE,
                false,
                0
        );

        assertThat(details.description()).isEqualTo("");
    }

    @Test
    void rejectsDescriptionOf5001Chars() {
        assertThatThrownBy(() -> new ProjectDetails(
                "Title",
                "Summary",
                "a".repeat(5001),
                List.of(),
                null,
                null,
                ProjectStatus.ACTIVE,
                false,
                0
        )).isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "description");
    }

    @Test
    void nullTechStackBecomesEmptyList() {
        ProjectDetails details = new ProjectDetails(
                "Title",
                "Summary",
                "Description",
                null,
                null,
                null,
                ProjectStatus.ACTIVE,
                false,
                0
        );

        assertThat(details.techStack()).isEmpty();
    }

    @Test
    void rejectsMoreThan10TechStackItems() {
        assertThatThrownBy(() -> new ProjectDetails(
                "Title",
                "Summary",
                "Description",
                List.of("1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11"),
                null,
                null,
                ProjectStatus.ACTIVE,
                false,
                0
        )).isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "techStack");
    }

    @Test
    void rejectsBlankTechStackItem() {
        assertThatThrownBy(() -> new ProjectDetails(
                "Title",
                "Summary",
                "Description",
                List.of("Java", "", "Spring"),
                null,
                null,
                ProjectStatus.ACTIVE,
                false,
                0
        )).isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "techStack");
    }

    @Test
    void rejectsTechStackItemOf31Chars() {
        assertThatThrownBy(() -> new ProjectDetails(
                "Title",
                "Summary",
                "Description",
                List.of("Java", "a".repeat(31)),
                null,
                null,
                ProjectStatus.ACTIVE,
                false,
                0
        )).isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "techStack");
    }

    @Test
    void techStackItemsAreTrimmedAndListIsUnmodifiable() {
        ProjectDetails details = new ProjectDetails(
                "Title",
                "Summary",
                "Description",
                List.of("  Java  ", "   Spring   "),
                null,
                null,
                ProjectStatus.ACTIVE,
                false,
                0
        );

        assertThat(details.techStack()).containsExactly("Java", "Spring");
    }

    @Test
    void rejectsRepoUrlWithHttpScheme() {
        assertThatThrownBy(() -> new ProjectDetails(
                "Title",
                "Summary",
                "Description",
                List.of(),
                URI.create("http://github.com/user/repo"),
                null,
                ProjectStatus.ACTIVE,
                false,
                0
        )).isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "repoUrl");
    }

    @Test
    void acceptsRepoUrlWithHttpsScheme() {
        ProjectDetails details = new ProjectDetails(
                "Title",
                "Summary",
                "Description",
                List.of(),
                URI.create("https://github.com/user/repo"),
                null,
                ProjectStatus.ACTIVE,
                false,
                0
        );

        assertThat(details.repoUrl()).isNotNull();
    }

    @Test
    void rejectsDemoUrlWithHttpScheme() {
        assertThatThrownBy(() -> new ProjectDetails(
                "Title",
                "Summary",
                "Description",
                List.of(),
                null,
                URI.create("http://kson.nu"),
                ProjectStatus.ACTIVE,
                false,
                0
        )).isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "demoUrl");
    }

    @Test
    void acceptsDemoUrlWithHttpsScheme() {
        ProjectDetails details = new ProjectDetails(
                "Title",
                "Summary",
                "Description",
                List.of(),
                null,
                URI.create("https://kson.nu"),
                ProjectStatus.ACTIVE,
                false,
                0
        );

        assertThat(details.demoUrl()).isNotNull();
    }

    @Test
    void rejectsNullStatus() {
        assertThatThrownBy(() -> new ProjectDetails(
                "Title",
                "Summary",
                "Description",
                List.of(),
                null,
                null,
                null,
                false,
                0
        )).isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "status");
    }

    @Test
    void rejectsNegativeSortOrder() {
        assertThatThrownBy(() -> new ProjectDetails(
                "Title",
                "Summary",
                "Description",
                List.of(),
                null,
                null,
                ProjectStatus.ACTIVE,
                false,
                -1
        )).isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "sortOrder");
    }

    @Test
    void rejectsNullTechStackItem() {
        assertThatThrownBy(() -> new ProjectDetails(
                "Title",
                "Summary",
                "Description",
                java.util.Arrays.asList("Java", null),
                null,
                null,
                ProjectStatus.ACTIVE,
                false,
                0
        )).isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "techStack");
    }

    @Test
    void acceptsHttpsImageUrl() {
        ProjectDetails details = withImage("https://cdn.kson.nu/kson-rental.webp");

        assertThat(details.imageUrl()).isEqualTo(URI.create("https://cdn.kson.nu/kson-rental.webp"));
    }

    @Test
    void acceptsSameOriginImagePath() {
        ProjectDetails details = withImage("/images/projects/kson-rental.webp");

        assertThat(details.imageUrl()).isEqualTo(URI.create("/images/projects/kson-rental.webp"));
    }

    @Test
    void imageUrlIsOptional() {
        assertThat(withImage(null).imageUrl()).isNull();
    }

    @Test
    void rejectsHttpImageUrl() {
        assertThatThrownBy(() -> withImage("http://example.com/a.png"))
                .isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "imageUrl");
    }

    @Test
    void rejectsProtocolRelativeImageUrl() {
        assertThatThrownBy(() -> withImage("//evil.example/a.png"))
                .isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "imageUrl");
    }

    @Test
    void rejectsRelativeImagePathWithoutLeadingSlash() {
        assertThatThrownBy(() -> withImage("images/a.png"))
                .isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "imageUrl");
    }

    private static ProjectDetails withImage(String imageUrl) {
        return new ProjectDetails("Title", "Summary", "", List.of(), null, null, ProjectStatus.ACTIVE, false, 0,
                imageUrl == null ? null : URI.create(imageUrl));
    }
}
