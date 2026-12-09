package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.ProjectDetails;
import nu.kson.portfolio.domain.project.ProjectStatus;
import nu.kson.portfolio.domain.project.Slug;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ProjectWebMapperTest {

    private static final Instant NOW = Instant.parse("2026-01-01T10:00:00Z");

    private static ProjectRequest request(String repoUrl, String status, Boolean featured, Integer sortOrder) {
        return new ProjectRequest("kson-rental", "Kson Rental", "Car rental demo", "Longer text", List.of("Java", "Spring"),
                repoUrl, null, status, featured, sortOrder, null);
    }

    @Test
    void toResponseCopiesAllFields() {
        ProjectDetails details = new ProjectDetails("Kson Rental", "Car rental demo", "Longer text", List.of("Java"),
                URI.create("https://github.com/nollable/x"), null, ProjectStatus.ACTIVE, true, 2);
        Project project = new Project(UUID.randomUUID(), Slug.of("kson-rental"), details, NOW, NOW, 7L);

        ProjectResponse response = ProjectWebMapper.toResponse(project);

        assertThat(response.slug()).isEqualTo("kson-rental");
        assertThat(response.title()).isEqualTo("Kson Rental");
        assertThat(response.techStack()).containsExactly("Java");
        assertThat(response.repoUrl()).isEqualTo("https://github.com/nollable/x");
        assertThat(response.demoUrl()).isNull();
        assertThat(response.status()).isEqualTo("ACTIVE");
        assertThat(response.featured()).isTrue();
        assertThat(response.sortOrder()).isEqualTo(2);
        assertThat(response.createdAt()).isEqualTo(NOW);
        assertThat(response.updatedAt()).isEqualTo(NOW);
        assertThat(response.version()).isEqualTo(7L);
    }

    @Test
    void toExpectedVersionReturnsTheRequestVersion() {
        ProjectRequest request = new ProjectRequest("kson-rental", "Kson Rental", "Car rental demo", "", List.of(),
                null, null, "ACTIVE", null, null, 3L);

        assertThat(ProjectWebMapper.toExpectedVersion(request)).isEqualTo(3L);
    }

    @Test
    void missingVersionThrowsWithFieldVersion() {
        assertThatThrownBy(() -> ProjectWebMapper.toExpectedVersion(request(null, "ACTIVE", null, null)))
                .isInstanceOf(DomainValidationException.class)
                .extracting(e -> ((DomainValidationException) e).getField()).isEqualTo("version");
    }

    @Test
    void toDetailsMapsAFullRequest() {
        ProjectDetails details = ProjectWebMapper.toDetails(request("https://github.com/nollable/x", "IN_PROGRESS", true, 3));

        assertThat(details.title()).isEqualTo("Kson Rental");
        assertThat(details.techStack()).containsExactly("Java", "Spring");
        assertThat(details.repoUrl()).isEqualTo(URI.create("https://github.com/nollable/x"));
        assertThat(details.status()).isEqualTo(ProjectStatus.IN_PROGRESS);
        assertThat(details.featured()).isTrue();
        assertThat(details.sortOrder()).isEqualTo(3);
    }

    @Test
    void nullFeaturedAndSortOrderGetDefaults() {
        ProjectDetails details = ProjectWebMapper.toDetails(request(null, "ACTIVE", null, null));

        assertThat(details.featured()).isFalse();
        assertThat(details.sortOrder()).isZero();
    }

    @Test
    void blankRepoUrlBecomesNull() {
        assertThat(ProjectWebMapper.toDetails(request("  ", "ACTIVE", null, null)).repoUrl()).isNull();
    }

    @Test
    void invalidStatusThrowsWithFieldStatus() {
        assertThatThrownBy(() -> ProjectWebMapper.toDetails(request(null, "active", null, null)))
                .isInstanceOf(DomainValidationException.class)
                .extracting(e -> ((DomainValidationException) e).getField()).isEqualTo("status");
        assertThatThrownBy(() -> ProjectWebMapper.toDetails(request(null, null, null, null)))
                .isInstanceOf(DomainValidationException.class)
                .extracting(e -> ((DomainValidationException) e).getField()).isEqualTo("status");
    }

    @Test
    void invalidUrlThrowsWithFieldRepoUrl() {
        assertThatThrownBy(() -> ProjectWebMapper.toDetails(request("ht tp://bad url", "ACTIVE", null, null)))
                .isInstanceOf(DomainValidationException.class)
                .extracting(e -> ((DomainValidationException) e).getField()).isEqualTo("repoUrl");
    }
}
