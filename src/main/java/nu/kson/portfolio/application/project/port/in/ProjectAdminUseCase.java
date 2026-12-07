package nu.kson.portfolio.application.project.port.in;

import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.ProjectDetails;
import nu.kson.portfolio.domain.project.Slug;

import java.util.List;

public interface ProjectAdminUseCase {
    List<Project> listAllProjects();
    /** Any status, ARCHIVED included. */
    Project getProject(Slug slug);
    Project createProject(Slug slug, ProjectDetails details);
    Project updateProject(Slug slug, ProjectDetails details);
    void deleteProject(Slug slug);
}
