package nu.kson.portfolio.application.project.port.out;

import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.Slug;

import java.util.List;
import java.util.Optional;

public interface ProjectRepository {
    Optional<Project> findBySlug(Slug slug);
    List<Project> findAll();
    boolean existsBySlug(Slug slug);
    Project save(Project project);
    void deleteBySlug(Slug slug);
}
