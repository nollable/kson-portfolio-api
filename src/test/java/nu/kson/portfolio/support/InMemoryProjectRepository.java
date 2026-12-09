package nu.kson.portfolio.support;

import nu.kson.portfolio.application.project.ProjectVersionConflictException;
import nu.kson.portfolio.application.project.SlugAlreadyExistsException;
import nu.kson.portfolio.application.project.port.out.ProjectRepository;
import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.Slug;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Behaves like the database: a new project (version {@code null}) gets version 0, every save increments
 * the version, and saving with a stale version throws {@link ProjectVersionConflictException}.
 */
public class InMemoryProjectRepository implements ProjectRepository {
    private final Map<String, Project> projects = new ConcurrentHashMap<>();

    @Override
    public Optional<Project> findBySlug(Slug slug) {
        return Optional.ofNullable(projects.get(slug.value()));
    }

    @Override
    public List<Project> findAll() {
        return List.copyOf(projects.values());
    }

    @Override
    public boolean existsBySlug(Slug slug) {
        return projects.containsKey(slug.value());
    }

    @Override
    public synchronized Project save(Project project) {
        Project stored = projects.get(project.slug().value());
        long nextVersion;
        if (project.version() == null) {
            if (stored != null) {
                throw new SlugAlreadyExistsException(project.slug());
            }
            nextVersion = 0;
        } else {
            if (stored == null || !Objects.equals(stored.version(), project.version())) {
                throw new ProjectVersionConflictException(project.slug(), project.version(),
                        stored == null ? null : stored.version());
            }
            nextVersion = project.version() + 1;
        }
        Project saved = new Project(project.id(), project.slug(), project.details(),
                project.createdAt(), project.updatedAt(), nextVersion);
        projects.put(saved.slug().value(), saved);
        return saved;
    }

    @Override
    public void deleteBySlug(Slug slug) {
        projects.remove(slug.value());
    }
}
