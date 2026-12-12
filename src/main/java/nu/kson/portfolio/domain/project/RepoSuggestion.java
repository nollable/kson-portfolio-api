package nu.kson.portfolio.domain.project;

import java.net.URI;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Form values suggested from a GitHub repository. Only a starting point: the admin edits them before saving,
 * so nothing here has to pass {@link ProjectDetails} validation on its own.
 *
 * @param slug     null when the repository name cannot be turned into a valid slug
 * @param demoUrl  null unless the repository has an HTTPS homepage
 * @param imageUrl GitHub's social preview image for the repository
 */
public record RepoSuggestion(String title, String slug, String summary, List<String> techStack,
                             URI repoUrl, URI demoUrl, URI imageUrl) {

    static final int MAX_TITLE = 100;
    static final int MAX_SUMMARY = 300;
    static final int MAX_TECH = 10;
    static final int MAX_TECH_LENGTH = 30;
    static final int MAX_SLUG = 60;

    public static RepoSuggestion from(RepoInfo info) {
        GitHubRepoRef ref = info.ref();
        return new RepoSuggestion(
                title(ref.name()),
                slug(ref.name()),
                summary(info.description()),
                techStack(info.languages()),
                ref.htmlUrl(),
                httpsOrNull(info.homepage()),
                URI.create("https://opengraph.githubassets.com/1/" + ref.owner() + "/" + ref.name()));
    }

    /** kson-portfolio-api becomes "Kson portfolio api". */
    static String title(String repoName) {
        String words = String.join(" ", repoName.split("[-_.]+")).trim();
        if (words.isEmpty()) {
            words = repoName;
        }
        String title = Character.toUpperCase(words.charAt(0)) + words.substring(1);
        return title.length() > MAX_TITLE ? title.substring(0, MAX_TITLE).trim() : title;
    }

    static String slug(String repoName) {
        String slug = repoName.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("^-+|-+$", "");
        if (slug.length() > MAX_SLUG) {
            slug = slug.substring(0, MAX_SLUG).replaceAll("-+$", "");
        }
        return slug.length() < 3 ? null : slug;
    }

    static String summary(String description) {
        if (description == null) {
            return "";
        }
        String s = description.trim().replaceAll("\\s+", " ");
        return s.length() > MAX_SUMMARY ? s.substring(0, MAX_SUMMARY - 3).trim() + "..." : s;
    }

    static List<String> techStack(List<String> languages) {
        List<String> result = new ArrayList<>();
        for (String language : languages) {
            if (language == null || language.isBlank() || language.trim().length() > MAX_TECH_LENGTH) {
                continue;
            }
            if (!result.contains(language.trim())) {
                result.add(language.trim());
            }
            if (result.size() == MAX_TECH) {
                break;
            }
        }
        return List.copyOf(result);
    }

    private static URI httpsOrNull(URI uri) {
        return uri != null && "https".equals(uri.getScheme()) && uri.getHost() != null ? uri : null;
    }
}
