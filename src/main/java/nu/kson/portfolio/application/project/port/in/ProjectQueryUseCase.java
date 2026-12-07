package nu.kson.portfolio.application.project.port.in;

import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.Slug;

import java.util.List;

public interface ProjectQueryUseCase {
    List<Project> listPublicProjects();
    Project getPublicProject(Slug slug);
}
