package nu.kson.portfolio.support;

import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.Slug;
import org.junit.jupiter.api.Test;

import static nu.kson.portfolio.support.TestProjects.details;
import static nu.kson.portfolio.support.TestProjects.project;
import static org.assertj.core.api.Assertions.assertThat;

class InMemoryProjectRepositoryTest {

    private final InMemoryProjectRepository repository = new InMemoryProjectRepository();

    @Test
    void saveThenFindBySlugReturnsTheProject() {
        Project project = project("test-project");

        repository.save(project);

        assertThat(repository.findBySlug(project.slug())).contains(project);
    }

    @Test
    void saveReturnsTheSavedProjectForNewAndUpdatedProjects() {
        Project project = project("test-project");

        assertThat(repository.save(project)).isSameAs(project);
        assertThat(repository.save(project)).isSameAs(project);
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

    @Test
    void savingAProjectWithTheSameSlugReplacesIt() {
        repository.save(project("test-project", details().title("First").build()));
        repository.save(project("test-project", details().title("Second").build()));

        assertThat(repository.findAll())
                .singleElement()
                .extracting(p -> p.details().title())
                .isEqualTo("Second");
    }
}
