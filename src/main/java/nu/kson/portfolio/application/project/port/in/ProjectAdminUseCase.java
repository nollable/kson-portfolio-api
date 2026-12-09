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
    /** Throws {@code ProjectVersionConflictException} if {@code expectedVersion} is not the current version. */
    Project updateProject(Slug slug, ProjectDetails details, long expectedVersion);
    void deleteProject(Slug slug);
}
