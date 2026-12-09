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

    @Test
    void versionConflictHasMessageSlugAndVersions() {
        ProjectVersionConflictException exception = new ProjectVersionConflictException(SLUG, 0L, 2L);

        assertThat(exception).hasMessage("Version conflict for project kson-rental: expected version 0, current version 2");
        assertThat(exception.getSlug()).isEqualTo(SLUG);
        assertThat(exception.getExpectedVersion()).isZero();
        assertThat(exception.getCurrentVersion()).isEqualTo(2L);
    }

    @Test
    void versionConflictWithoutCurrentVersionLeavesItOutOfTheMessage() {
        ProjectVersionConflictException exception = new ProjectVersionConflictException(SLUG, 0L, null);

        assertThat(exception).hasMessage("Version conflict for project kson-rental: expected version 0");
        assertThat(exception.getCurrentVersion()).isNull();
    }
}
