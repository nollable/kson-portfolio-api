package nu.kson.portfolio.domain.project;

import nu.kson.portfolio.domain.DomainValidationException;

import java.net.URI;
import java.util.List;
import java.util.Objects;

public record ProjectDetails(
        String title,
        String summary,
        String description,
        List<String> techStack,
        URI repoUrl,
        URI demoUrl,
        ProjectStatus status,
        boolean featured,
        int sortOrder
) {
    public ProjectDetails {
        // Validate title
        if (title == null || title.trim().isEmpty()) {
            throw new DomainValidationException("title", "Title must not be blank");
        }
        title = title.trim();
        if (title.length() > 100) {
            throw new DomainValidationException("title", "Title must not exceed 100 characters");
        }

        // Validate summary
        if (summary == null || summary.trim().isEmpty()) {
            throw new DomainValidationException("summary", "Summary must not be blank");
        }
        summary = summary.trim();
        if (summary.length() > 300) {
            throw new DomainValidationException("summary", "Summary must not exceed 300 characters");
        }

        // Validate description
        if (description == null) {
            description = "";
        }
        if (description.length() > 5000) {
            throw new DomainValidationException("description", "Description must not exceed 5000 characters");
        }

        // Validate techStack
        if (techStack == null) {
            techStack = List.of();
        }
        if (techStack.size() > 10) {
            throw new DomainValidationException("techStack", "Tech stack must not exceed 10 items");
        }
        var trimmedTechStack = techStack.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .peek(s -> {
                    if (s.isEmpty()) {
                        throw new DomainValidationException("techStack", "Tech stack items must not be blank");
                    }
                    if (s.length() > 30) {
                        throw new DomainValidationException("techStack", "Tech stack items must not exceed 30 characters");
                    }
                })
                .toList();
        techStack = List.copyOf(trimmedTechStack);

        // Validate URLs
        if (repoUrl != null && (!"https".equals(repoUrl.getScheme()) || repoUrl.getHost() == null)) {
            throw new DomainValidationException("repoUrl", "Repository URL must be a valid HTTPS URL with a host");
        }
        if (demoUrl != null && (!"https".equals(demoUrl.getScheme()) || demoUrl.getHost() == null)) {
            throw new DomainValidationException("demoUrl", "Demo URL must be a valid HTTPS URL with a host");
        }

        // Validate status
        if (status == null) {
            throw new DomainValidationException("status", "Status must not be null");
        }

        // Validate sortOrder
        if (sortOrder < 0) {
            throw new DomainValidationException("sortOrder", "Sort order must not be negative");
        }
    }
}
