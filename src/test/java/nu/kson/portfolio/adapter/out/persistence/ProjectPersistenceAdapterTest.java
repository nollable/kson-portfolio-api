package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.TestcontainersConfiguration;
import nu.kson.portfolio.application.project.ProjectVersionConflictException;
import nu.kson.portfolio.application.project.SlugAlreadyExistsException;
import nu.kson.portfolio.application.project.port.out.ProjectRepository;
import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.ProjectDetails;
import nu.kson.portfolio.domain.project.ProjectStatus;
import nu.kson.portfolio.domain.project.Slug;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import java.util.Optional;
import java.util.UUID;

import static nu.kson.portfolio.support.TestProjects.NOW;
import static nu.kson.portfolio.support.TestProjects.details;
import static nu.kson.portfolio.support.TestProjects.project;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
class ProjectPersistenceAdapterTest {

    private final ProjectRepository projectRepository;
    private final ProjectJpaRepository projectJpaRepository;

    @Autowired
    ProjectPersistenceAdapterTest(ProjectRepository projectRepository, ProjectJpaRepository projectJpaRepository) {
        this.projectRepository = projectRepository;
        this.projectJpaRepository = projectJpaRepository;
    }

    @BeforeEach
    void beforeEach() {
        projectJpaRepository.deleteAll();
    }

    @Test
    void save_then_findBySlug_returns_an_equal_Project() {
        // Given: every field set, so that a mapping error in any of them is caught
        Project project = project("test-project", details()
                .title("Test Title")
                .summary("Test Summary")
                .description("Test Description")
                .techStack("Java", "Spring")
                .repoUrl("https://github.com/test/repo")
                .demoUrl("https://demo.test.com")
                .status(ProjectStatus.IN_PROGRESS)
                .featured(true)
                .sortOrder(1)
                .build());

        // When
        projectRepository.save(project);
        Optional<Project> found = projectRepository.findBySlug(project.slug());

        // Then: compare with the original, not with what save() returned, so that a mapping
        // error in both directions cannot cancel out. The only difference is the version the database set.
        assertThat(found).isPresent();
        assertThat(found.get()).usingRecursiveComparison().isEqualTo(withVersion(project, 0L));
    }

    private static Project withVersion(Project project, Long version) {
        return new Project(project.id(), project.slug(), project.details(), project.createdAt(), project.updatedAt(), version);
    }

    @Test
    void a_new_project_gets_version_0() {
        Project project = project("test-project");

        Project saved = projectRepository.save(project);

        assertThat(saved).usingRecursiveComparison().isEqualTo(withVersion(project, 0L));
    }

    @Test
    void an_update_gives_version_1() {
        Project saved = projectRepository.save(project("test-project"));
        Project changed = saved.update(details().title("Updated Title").build(), NOW);

        projectRepository.save(changed);

        assertThat(projectRepository.findBySlug(saved.slug())).get()
                .usingRecursiveComparison().isEqualTo(withVersion(changed, 1L));
    }

    @Test
    void two_saves_from_the_same_version_conflict_on_the_second() {
        // Given: two requests that both read version 0, past the service's version check
        Project read = projectRepository.save(project("test-project"));
        Project first = read.update(details().title("First").build(), NOW);
        Project second = read.update(details().title("Second").build(), NOW);
        projectRepository.save(first);

        // When / Then: merge() loads the row, sees version 1 instead of 0 and refuses
        assertThatThrownBy(() -> projectRepository.save(second))
                .isInstanceOf(ProjectVersionConflictException.class);
        assertThat(projectRepository.findBySlug(read.slug())).get()
                .usingRecursiveComparison().isEqualTo(withVersion(first, 1L));
    }

    @Test
    void findBySlug_on_unknown_slug_returns_empty() {
        assertThat(projectRepository.findBySlug(new Slug("unknown-slug"))).isEmpty();
    }

    @Test
    void saving_again_with_the_same_id_updates_the_row() {
        // Given
        Project saved = projectRepository.save(project("test-project"));

        // When
        projectRepository.save(saved.update(details().title("Updated Title").build(), NOW));

        // Then
        assertThat(projectRepository.findBySlug(saved.slug()))
                .get()
                .extracting(p -> p.details().title())
                .isEqualTo("Updated Title");
        assertThat(projectRepository.findAll()).hasSize(1);
    }

    @Test
    void saving_a_second_project_with_the_same_slug_throws_SlugAlreadyExists() {
        // Given: the service's existsBySlug check is bypassed, as in a race between two creates
        ProjectDetails details = details().build();
        Project first = Project.create(UUID.fromString("00000000-0000-0000-0000-000000000001"), Slug.of("test-project"), details, NOW);
        Project second = Project.create(UUID.fromString("00000000-0000-0000-0000-000000000002"), Slug.of("test-project"), details, NOW);
        projectRepository.save(first);

        // When / Then
        assertThatThrownBy(() -> projectRepository.save(second))
                .isInstanceOf(SlugAlreadyExistsException.class);
        assertThat(projectRepository.findAll())
                .singleElement()
                .extracting(Project::id)
                .isEqualTo(first.id());
    }

    @Test
    void existsBySlug_true_after_save_false_after_deleteBySlug() {
        // Given
        Slug slug = Slug.of("test-project");
        projectRepository.save(project("test-project"));

        // When / Then
        assertThat(projectRepository.existsBySlug(slug)).isTrue();
        projectRepository.deleteBySlug(slug);
        assertThat(projectRepository.existsBySlug(slug)).isFalse();
    }

    @Test
    void techStack_with_3_items_survives_the_round_trip() {
        // Given
        projectRepository.save(project("test-project", details().techStack("Java", "Spring", "PostgreSQL").build()));

        // When / Then
        assertThat(projectRepository.findBySlug(Slug.of("test-project")))
                .get()
                .extracting(p -> p.details().techStack())
                .isEqualTo(java.util.List.of("Java", "Spring", "PostgreSQL"));
    }

    @Test
    void findAll_returns_all_saved_projects() {
        // Given
        projectRepository.save(project("project-1", details().repoUrl("https://github.com/test/repo1").build()));
        projectRepository.save(project("project-2", details().demoUrl("https://demo.test.com/2")
                .status(ProjectStatus.IN_PROGRESS).build()));

        // When / Then
        assertThat(projectRepository.findAll()).hasSize(2);
    }
}
