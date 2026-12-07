package nu.kson.portfolio.support;

import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.ProjectDetails;
import nu.kson.portfolio.domain.project.ProjectStatus;
import nu.kson.portfolio.domain.project.Slug;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Test data for projects. Every value has a valid default, so a test only sets what it is about:
 * <pre>
 * ProjectDetails details = TestProjects.details().title("Alpha").sortOrder(2).build();
 * Project project = TestProjects.project("alpha", details);
 * </pre>
 */
public final class TestProjects {

    public static final Instant NOW = Instant.parse("2026-01-01T10:00:00Z");

    private TestProjects() {
    }

    public static DetailsBuilder details() {
        return new DetailsBuilder();
    }

    /** A project with default details, created at {@link #NOW}. */
    public static Project project(String slug) {
        return project(slug, details().build());
    }

    /** A project created at {@link #NOW}. The id is derived from the slug, so it is stable between runs. */
    public static Project project(String slug, ProjectDetails details) {
        UUID id = UUID.nameUUIDFromBytes(slug.getBytes(StandardCharsets.UTF_8));
        return Project.create(id, Slug.of(slug), details, NOW);
    }

    public static final class DetailsBuilder {
        private String title = "Title";
        private String summary = "Summary";
        private String description = "Description";
        private List<String> techStack = List.of("Java");
        private URI repoUrl;
        private URI demoUrl;
        private ProjectStatus status = ProjectStatus.ACTIVE;
        private boolean featured;
        private int sortOrder;

        private DetailsBuilder() {
        }

        public DetailsBuilder title(String title) {
            this.title = title;
            return this;
        }

        public DetailsBuilder summary(String summary) {
            this.summary = summary;
            return this;
        }

        public DetailsBuilder description(String description) {
            this.description = description;
            return this;
        }

        public DetailsBuilder techStack(String... techStack) {
            this.techStack = List.of(techStack);
            return this;
        }

        public DetailsBuilder repoUrl(String repoUrl) {
            this.repoUrl = repoUrl == null ? null : URI.create(repoUrl);
            return this;
        }

        public DetailsBuilder demoUrl(String demoUrl) {
            this.demoUrl = demoUrl == null ? null : URI.create(demoUrl);
            return this;
        }

        public DetailsBuilder status(ProjectStatus status) {
            this.status = status;
            return this;
        }

        public DetailsBuilder featured(boolean featured) {
            this.featured = featured;
            return this;
        }

        public DetailsBuilder sortOrder(int sortOrder) {
            this.sortOrder = sortOrder;
            return this;
        }

        public ProjectDetails build() {
            return new ProjectDetails(title, summary, description, techStack, repoUrl, demoUrl,
                    status, featured, sortOrder);
        }
    }
}
