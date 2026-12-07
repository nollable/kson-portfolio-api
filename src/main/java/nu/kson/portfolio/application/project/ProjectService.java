package nu.kson.portfolio.application.project;

import nu.kson.portfolio.application.project.port.in.ProjectQueryUseCase;
import nu.kson.portfolio.application.project.port.out.ProjectRepository;
import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.Slug;

import java.time.Clock;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Supplier;

public class ProjectService implements ProjectQueryUseCase {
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
        Optional<Project> project = repository.findBySlug(slug);
        if (project.isEmpty()) {
            throw new ProjectNotFoundException(slug);
        }
        if (!project.get().isPubliclyVisible()) {
            throw new ProjectNotFoundException(slug);
        }
        return project.get();
    }
}
