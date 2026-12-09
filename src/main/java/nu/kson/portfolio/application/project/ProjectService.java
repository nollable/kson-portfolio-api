package nu.kson.portfolio.application.project;

import nu.kson.portfolio.application.project.port.in.ProjectAdminUseCase;
import nu.kson.portfolio.application.project.port.in.ProjectQueryUseCase;
import nu.kson.portfolio.application.project.port.out.ProjectRepository;
import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.ProjectDetails;
import nu.kson.portfolio.domain.project.Slug;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.function.Supplier;

public class ProjectService implements ProjectQueryUseCase, ProjectAdminUseCase {
    private final ProjectRepository repository;
    private final Clock clock;
    private final Supplier<UUID> idGenerator;

    public ProjectService(ProjectRepository repository, Clock clock, Supplier<UUID> idGenerator) {
        this.repository = repository;
        this.clock = clock;
        this.idGenerator = idGenerator;
    }

    @Override
    public List<Project> listPublicProjects() {
        return repository.findAll().stream()
                .filter(Project::isPubliclyVisible)
                .sorted(Project.DISPLAY_ORDER)
                .toList();
    }

    @Override
    public Project getPublicProject(Slug slug) {
        return repository.findBySlug(slug)
                .filter(Project::isPubliclyVisible)
                .orElseThrow(() -> new ProjectNotFoundException(slug));
    }

    @Override
    public List<Project> listAllProjects() {
        return repository.findAll().stream()
                .sorted(Project.DISPLAY_ORDER)
                .toList();
    }

    @Override
    public Project getProject(Slug slug) {
        return repository.findBySlug(slug).orElseThrow(() -> new ProjectNotFoundException(slug));
    }

    @Override
    public Project createProject(Slug slug, ProjectDetails details) {
        if (repository.existsBySlug(slug)) {
            throw new SlugAlreadyExistsException(slug);
        }
        
        UUID id = idGenerator.get();
        Instant now = clock.instant();
        Project project = Project.create(id, slug, details, now);
        return repository.save(project);
    }

    @Override
    public Project updateProject(Slug slug, ProjectDetails details, long expectedVersion) {
        Project existing = repository.findBySlug(slug).orElseThrow(() -> new ProjectNotFoundException(slug));
        if (existing.version() == null || existing.version() != expectedVersion) {
            throw new ProjectVersionConflictException(slug, expectedVersion, existing.version());
        }
        return repository.save(existing.update(details, clock.instant()));
    }

    @Override
    public void deleteProject(Slug slug) {
        if (!repository.existsBySlug(slug)) {
            throw new ProjectNotFoundException(slug);
        }
        repository.deleteBySlug(slug);
    }
}
