package nu.kson.portfolio.support;

import nu.kson.portfolio.application.project.ProjectVersionConflictException;
import nu.kson.portfolio.application.project.SlugAlreadyExistsException;
import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.Slug;
import org.junit.jupiter.api.Test;

import static nu.kson.portfolio.support.TestProjects.NOW;
import static nu.kson.portfolio.support.TestProjects.details;
import static nu.kson.portfolio.support.TestProjects.project;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class InMemoryProjectRepositoryTest {

    private final InMemoryProjectRepository repository = new InMemoryProjectRepository();

    @Test
    void saveThenFindBySlugReturnsTheSavedProject() {
        Project saved = repository.save(project("test-project"));

        assertThat(repository.findBySlug(saved.slug())).contains(saved);
    }

    @Test
    void savingANewProjectGivesVersionZero() {
        Project saved = repository.save(project("test-project"));

        assertThat(saved.version()).isZero();
    }

    @Test
    void savingWithTheCurrentVersionIncrementsTheVersion() {
        Project saved = repository.save(project("test-project"));

        Project updated = repository.save(saved.update(details().title("Second").build(), NOW));

        assertThat(updated.version()).isEqualTo(1L);
        assertThat(repository.findBySlug(saved.slug())).get()
                .extracting(p -> p.details().title()).isEqualTo("Second");
    }

    @Test
    void savingWithAStaleVersionThrowsVersionConflict() {
        Project saved = repository.save(project("test-project"));
        repository.save(saved.update(details().title("First change").build(), NOW));

        assertThatThrownBy(() -> repository.save(saved.update(details().title("Second change").build(), NOW)))
                .isInstanceOf(ProjectVersionConflictException.class);
        assertThat(repository.findBySlug(saved.slug())).get()
                .extracting(p -> p.details().title()).isEqualTo("First change");
    }

    @Test
    void savingANewProjectWithAnExistingSlugThrowsSlugAlreadyExists() {
        repository.save(project("test-project"));

        assertThatThrownBy(() -> repository.save(project("test-project")))
                .isInstanceOf(SlugAlreadyExistsException.class);
    }

    @Test
    void findBySlugOnUnknownSlugReturnsEmpty() {
        assertThat(repository.findBySlug(Slug.of("unknown-slug"))).isEmpty();
    }

    @Test
    void existsBySlugIsTrueAfterSaveAndFalseAfterDeleteBySlug() {
        Project project = project("test-project");

        repository.save(project);
        assertThat(repository.existsBySlug(project.slug())).isTrue();

        repository.deleteBySlug(project.slug());
        assertThat(repository.existsBySlug(project.slug())).isFalse();
    }
}
