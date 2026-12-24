package nu.kson.portfolio.adapter.in.web;

import java.util.List;

/** {@code version} is the version the client read. Required for PUT, ignored for POST. */
public record ProjectRequest(String slug, String title, String summary, String description, List<String> techStack,
                             String repoUrl, String demoUrl, String status, Boolean featured, Integer sortOrder,
                             Long version, String imageUrl, String summaryEn, String descriptionEn) {

    /** Without English texts. */
    public ProjectRequest(String slug, String title, String summary, String description, List<String> techStack,
                          String repoUrl, String demoUrl, String status, Boolean featured, Integer sortOrder,
                          Long version, String imageUrl) {
        this(slug, title, summary, description, techStack, repoUrl, demoUrl, status, featured, sortOrder, version,
                imageUrl, null, null);
    }

    /** Without an image. */
    public ProjectRequest(String slug, String title, String summary, String description, List<String> techStack,
                          String repoUrl, String demoUrl, String status, Boolean featured, Integer sortOrder,
                          Long version) {
        this(slug, title, summary, description, techStack, repoUrl, demoUrl, status, featured, sortOrder, version, null);
    }
}
