package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.adapter.out.persistence.ProjectEntityMapper;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.ProjectDetails;
import nu.kson.portfolio.domain.project.Slug;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ProjectEnglishTextsTest {

    private static final Instant NOW = Instant.parse("2026-01-01T10:00:00Z");

    private static ProjectRequest request(String summaryEn, String descriptionEn) {
        return new ProjectRequest("kson-rental", "Kson Rental", "Biluthyrning", "Längre text", List.of(),
                null, null, "ACTIVE", false, 0, null, null, summaryEn, descriptionEn);
    }

    @Test
    void keepsEnglishTextsThroughPersistenceAndResponse() {
        ProjectDetails details = ProjectWebMapper.toDetails(request("Car rental", "Longer text"));
        Project project = new Project(UUID.randomUUID(), Slug.of("kson-rental"), details, NOW, NOW, 1L);

        Project stored = ProjectEntityMapper.toDomain(ProjectEntityMapper.toEntity(project));
        ProjectResponse response = ProjectWebMapper.toResponse(stored);

        assertThat(response.summaryEn()).isEqualTo("Car rental");
        assertThat(response.descriptionEn()).isEqualTo("Longer text");
    }

    @Test
    void treatsMissingEnglishTextsAsEmpty() {
        ProjectDetails details = ProjectWebMapper.toDetails(request(null, null));

        assertThat(details.summaryEn()).isEmpty();
        assertThat(details.descriptionEn()).isEmpty();
    }

    @Test
    void rejectsTooLongEnglishSummary() {
        assertThatThrownBy(() -> ProjectWebMapper.toDetails(request("a".repeat(301), "")))
                .isInstanceOf(DomainValidationException.class)
                .hasMessageContaining("English summary");
    }
}
