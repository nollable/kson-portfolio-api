package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.ProjectDetails;
import nu.kson.portfolio.domain.project.ProjectStatus;
import nu.kson.portfolio.domain.project.Slug;

import java.net.URI;

public final class ProjectWebMapper {

    private ProjectWebMapper() {
    }

    public static ProjectResponse toResponse(Project project) {
        ProjectDetails d = project.details();
        return new ProjectResponse(
                project.slug().value(),
                d.title(),
                d.summary(),
                d.description(),
                d.techStack(),
                d.repoUrl() == null ? null : d.repoUrl().toString(),
                d.demoUrl() == null ? null : d.demoUrl().toString(),
                d.status().name(),
                d.featured(),
                d.sortOrder(),
                project.createdAt(),
                project.updatedAt(),
                project.version(),
                d.imageUrl() == null ? null : d.imageUrl().toString(),
                d.summaryEn(),
                d.descriptionEn());
    }

    public static Slug toSlug(String value) {
        return Slug.of(value);
    }

    public static ProjectDetails toDetails(ProjectRequest request) {
        return new ProjectDetails(
                request.title(),
                request.summary(),
                request.description(),
                request.techStack(),
                toUrl(request.repoUrl(), "repoUrl"),
                toUrl(request.demoUrl(), "demoUrl"),
                toStatus(request.status()),
                request.featured() != null && request.featured(),
                request.sortOrder() == null ? 0 : request.sortOrder(),
                toUrl(request.imageUrl(), "imageUrl"),
                request.summaryEn(),
                request.descriptionEn());
    }

    /** The version the client read. Required when updating, so that a stale client gets 409 instead of overwriting. */
    public static long toExpectedVersion(ProjectRequest request) {
        if (request.version() == null) {
            throw new DomainValidationException("version", "Version is required when updating a project");
        }
        return request.version();
    }

    private static URI toUrl(String value, String field) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return URI.create(value.trim());
        } catch (IllegalArgumentException e) {
            throw new DomainValidationException(field, "Invalid URL: " + value);
        }
    }

    private static ProjectStatus toStatus(String value) {
        if (value == null) {
            throw new DomainValidationException("status", "Status is required");
        }
        try {
            return ProjectStatus.valueOf(value);
        } catch (IllegalArgumentException e) {
            throw new DomainValidationException("status", "Unknown status: " + value);
        }
    }
}
