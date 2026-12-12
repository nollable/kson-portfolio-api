package nu.kson.portfolio.domain.project;

import nu.kson.portfolio.domain.DomainValidationException;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ProjectTest {
    
    private static final UUID TEST_ID = UUID.randomUUID();
    private static final Slug TEST_SLUG = Slug.of("test-project");
    private static final ProjectDetails TEST_DETAILS = new ProjectDetails(
            "Test Project",
            "Test Summary",
            "Test Description",
            List.of("Java"),
            null,
            null,
            ProjectStatus.ACTIVE,
            false,
            0
    );
    private static final Instant NOW = Instant.parse("2026-01-01T10:00:00Z");
    
    @Test
    void createSetsIdSlugDetailsAndCreatedAtUpdatedAtToNow() {
        Project project = Project.create(TEST_ID, TEST_SLUG, TEST_DETAILS, NOW);
        
        assertThat(project.id()).isEqualTo(TEST_ID);
        assertThat(project.slug()).isEqualTo(TEST_SLUG);
        assertThat(project.details()).isEqualTo(TEST_DETAILS);
        assertThat(project.createdAt()).isEqualTo(NOW);
        assertThat(project.updatedAt()).isEqualTo(NOW);
    }
    
    @Test
    void updateReplacesDetailsAndSetsUpdatedAt() {
        Project project = Project.create(TEST_ID, TEST_SLUG, TEST_DETAILS, NOW);
        Instant later = Instant.parse("2026-01-01T11:00:00Z");
        
        ProjectDetails newDetails = new ProjectDetails(
                "Updated Project",
                "Updated Summary",
                "Updated Description",
                List.of("Spring"),
                null,
                null,
                ProjectStatus.IN_PROGRESS,
                true,
                5
        );
        
        Project updatedProject = project.update(newDetails, later);
        
        assertThat(updatedProject.id()).isEqualTo(TEST_ID);
        assertThat(updatedProject.slug()).isEqualTo(TEST_SLUG);
        assertThat(updatedProject.details()).isEqualTo(newDetails);
        assertThat(updatedProject.createdAt()).isEqualTo(NOW);
        assertThat(updatedProject.updatedAt()).isEqualTo(later);
    }
    
    @Test
    void createGivesNullVersion() {
        Project project = Project.create(TEST_ID, TEST_SLUG, TEST_DETAILS, NOW);

        assertThat(project.version()).isNull();
    }

    @Test
    void updateKeepsTheVersion() {
        Project saved = new Project(TEST_ID, TEST_SLUG, TEST_DETAILS, NOW, NOW, 4L);

        Project updated = saved.update(TEST_DETAILS, Instant.parse("2026-01-01T11:00:00Z"));

        assertThat(updated.version()).isEqualTo(4L);
    }

    @Test
    void negativeVersionThrowsDomainValidationException() {
        assertThatThrownBy(() -> new Project(TEST_ID, TEST_SLUG, TEST_DETAILS, NOW, NOW, -1L))
                .isInstanceOf(DomainValidationException.class)
                .hasMessage("Project version must not be negative")
                .extracting("field").isEqualTo("version");
    }

    @Test
    void nullIdThrowsDomainValidationException() {
        assertThatThrownBy(() -> new Project(null, TEST_SLUG, TEST_DETAILS, NOW, NOW, null))
                .isInstanceOf(DomainValidationException.class)
                .hasMessage("Project id must not be null")
                .extracting("field").isEqualTo("id");
    }
    
    @Test
    void nullSlugThrowsDomainValidationException() {
        assertThatThrownBy(() -> new Project(TEST_ID, null, TEST_DETAILS, NOW, NOW, null))
                .isInstanceOf(DomainValidationException.class)
                .hasMessage("Project slug must not be null")
                .extracting("field").isEqualTo("slug");
    }
    
    @Test
    void nullDetailsThrowsDomainValidationException() {
        assertThatThrownBy(() -> new Project(TEST_ID, TEST_SLUG, null, NOW, NOW, null))
                .isInstanceOf(DomainValidationException.class)
                .hasMessage("Project details must not be null")
                .extracting("field").isEqualTo("details");
    }
    
    @Test
    void nullCreatedAtThrowsDomainValidationException() {
        assertThatThrownBy(() -> new Project(TEST_ID, TEST_SLUG, TEST_DETAILS, null, NOW, null))
                .isInstanceOf(DomainValidationException.class)
                .hasMessage("Project created at must not be null")
                .extracting("field").isEqualTo("createdAt");
    }
    
    @Test
    void nullUpdatedAtThrowsDomainValidationException() {
        assertThatThrownBy(() -> new Project(TEST_ID, TEST_SLUG, TEST_DETAILS, NOW, null, null))
                .isInstanceOf(DomainValidationException.class)
                .hasMessage("Project updated at must not be null")
                .extracting("field").isEqualTo("updatedAt");
    }
    
    @Test
    void updatedAtBeforeCreatedAtThrowsDomainValidationException() {
        Instant earlier = Instant.parse("2026-01-01T09:00:00Z");
        
        assertThatThrownBy(() -> new Project(TEST_ID, TEST_SLUG, TEST_DETAILS, NOW, earlier, null))
                .isInstanceOf(DomainValidationException.class)
                .hasMessage("Project updated at must not be before created at")
                .extracting("field").isEqualTo("updatedAt");
    }
    
    @Test
    void isPubliclyVisibleIsFalseOnlyForHidden() {
        Project activeProject = Project.create(TEST_ID, TEST_SLUG, 
                new ProjectDetails("Test", "Summary", "", List.of(), null, null, ProjectStatus.ACTIVE, false, 0), NOW);
        
        Project inProgressProject = Project.create(TEST_ID, TEST_SLUG, 
                new ProjectDetails("Test", "Summary", "", List.of(), null, null, ProjectStatus.IN_PROGRESS, false, 0), NOW);
        
        Project archivedProject = Project.create(TEST_ID, TEST_SLUG, 
                new ProjectDetails("Test", "Summary", "", List.of(), null, null, ProjectStatus.ARCHIVED, false, 0), NOW);
        
        assertThat(activeProject.isPubliclyVisible()).isTrue();
        assertThat(inProgressProject.isPubliclyVisible()).isTrue();
        Project hiddenProject = Project.create(TEST_ID, TEST_SLUG,
                new ProjectDetails("Test", "Summary", "", List.of(), null, null, ProjectStatus.HIDDEN, false, 0), NOW);
        
        assertThat(archivedProject.isPubliclyVisible()).isTrue();
        assertThat(hiddenProject.isPubliclyVisible()).isFalse();
    }

    @Test
    void displayOrderPutsArchivedLastEvenWhenFeatured() {
        Project archived = Project.create(UUID.randomUUID(), Slug.of("old"),
                new ProjectDetails("Old", "Summary", "", List.of(), null, null, ProjectStatus.ARCHIVED, true, 0), NOW);
        Project active = Project.create(UUID.randomUUID(), Slug.of("new"),
                new ProjectDetails("New", "Summary", "", List.of(), null, null, ProjectStatus.ACTIVE, false, 5), NOW);

        assertThat(java.util.stream.Stream.of(archived, active).sorted(Project.DISPLAY_ORDER).toList())
                .containsExactly(active, archived);
    }
    
    @Test
    void displayOrderSortsFeaturedFirstThenSortOrderThenTitle() {
        Project project1 = Project.create(UUID.randomUUID(), Slug.of("project-1"),
                new ProjectDetails("B Project", "Summary", "", List.of(), null, null, ProjectStatus.ACTIVE, true, 1), NOW);
        
        Project project2 = Project.create(UUID.randomUUID(), Slug.of("project-2"),
                new ProjectDetails("A Project", "Summary", "", List.of(), null, null, ProjectStatus.ACTIVE, false, 0), NOW);
        
        Project project3 = Project.create(UUID.randomUUID(), Slug.of("project-3"),
                new ProjectDetails("C Project", "Summary", "", List.of(), null, null, ProjectStatus.ACTIVE, true, 0), NOW);
        
        Project project4 = Project.create(UUID.randomUUID(), Slug.of("project-4"),
                new ProjectDetails("D Project", "Summary", "", List.of(), null, null, ProjectStatus.ACTIVE, false, 1), NOW);
        
        // Test the DISPLAY_ORDER comparator directly by creating a mutable list
        List<Project> projects = new ArrayList<>();
        projects.add(project1);
        projects.add(project2);
        projects.add(project3);
        projects.add(project4);
        
        projects.sort(Project.DISPLAY_ORDER);
        
        // Featured first: project3 and project1, ordered by sortOrder (0 before 1).
        // Then the non-featured: project2 and project4, also ordered by sortOrder (0 before 1).
        // Title never decides here; see displayOrderUsesTitleWhenFeaturedAndSortOrderAreEqual.
        assertThat(projects).containsExactly(project3, project1, project2, project4);
    }

    @Test
    void displayOrderUsesTitleWhenFeaturedAndSortOrderAreEqual() {
        Project beta = Project.create(UUID.randomUUID(), Slug.of("beta"),
                new ProjectDetails("Beta", "Summary", "", List.of(), null, null, ProjectStatus.ACTIVE, false, 3), NOW);
        Project alpha = Project.create(UUID.randomUUID(), Slug.of("alpha"),
                new ProjectDetails("Alpha", "Summary", "", List.of(), null, null, ProjectStatus.ACTIVE, false, 3), NOW);

        List<Project> projects = new ArrayList<>(List.of(beta, alpha));
        projects.sort(Project.DISPLAY_ORDER);

        assertThat(projects).containsExactly(alpha, beta);
    }

    @Test
    void displayOrderComparesTitlesIgnoringCase() {
        Project zebra = Project.create(UUID.randomUUID(), Slug.of("zebra"),
                new ProjectDetails("Zebra", "Summary", "", List.of(), null, null, ProjectStatus.ACTIVE, false, 0), NOW);
        Project kson = Project.create(UUID.randomUUID(), Slug.of("kson"),
                new ProjectDetails("kson", "Summary", "", List.of(), null, null, ProjectStatus.ACTIVE, false, 0), NOW);

        List<Project> projects = new ArrayList<>(List.of(zebra, kson));
        projects.sort(Project.DISPLAY_ORDER);

        assertThat(projects).containsExactly(kson, zebra);
    }
}
