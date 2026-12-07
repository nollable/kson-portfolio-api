package nu.kson.portfolio.application.project;

import nu.kson.portfolio.domain.project.Slug;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ProjectExceptionsTest {

    private static final Slug SLUG = Slug.of("kson-rental");

    @Test
    void projectNotFoundHasMessageAndSlug() {
        ProjectNotFoundException exception = new ProjectNotFoundException(SLUG);

        assertThat(exception).hasMessage("Project not found: kson-rental");
        assertThat(exception.getSlug()).isEqualTo(SLUG);
    }

    @Test
    void slugAlreadyExistsHasMessageAndSlug() {
        SlugAlreadyExistsException exception = new SlugAlreadyExistsException(SLUG);

        assertThat(exception).hasMessage("Slug already exists: kson-rental");
        assertThat(exception.getSlug()).isEqualTo(SLUG);
    }
}
