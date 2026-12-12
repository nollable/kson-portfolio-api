package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.project.RepoSuggestion;

import java.util.List;

/** Suggested form values. slug and demoUrl may be null. */
public record RepoSuggestionResponse(String title, String slug, String summary, List<String> techStack,
                                     String repoUrl, String demoUrl, String imageUrl) {

    static RepoSuggestionResponse from(RepoSuggestion s) {
        return new RepoSuggestionResponse(s.title(), s.slug(), s.summary(), s.techStack(),
                s.repoUrl().toString(),
                s.demoUrl() == null ? null : s.demoUrl().toString(),
                s.imageUrl().toString());
    }
}
