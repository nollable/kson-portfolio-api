package nu.kson.portfolio.support;

import nu.kson.portfolio.application.project.port.out.ProjectRepository;
import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.Slug;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

public class InMemoryProjectRepository implements ProjectRepository {
    private final Map<String, Project> projects = new ConcurrentHashMap<>();

    @Override
    public Optional<Project> findBySlug(Slug slug) {
        return Optional.ofNullable(projects.get(slug.value()));
    }

    @Override
    public List<Project> findAll() {
        return projects.values().stream().collect(Collectors.toList());
    }

    @Override
    public boolean existsBySlug(Slug slug) {
        return projects.containsKey(slug.value());
    }

    @Override
    public Project save(Project project) {
        projects.put(project.slug().value(), project);
        return project;
    }

    @Override
    public void deleteBySlug(Slug slug) {
        projects.remove(slug.value());
    }
}
