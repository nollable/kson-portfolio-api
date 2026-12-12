package nu.kson.portfolio.domain.project;

import nu.kson.portfolio.domain.DomainValidationException;

import java.net.URI;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Owner and name of a GitHub repository, e.g. nollable/kson-portfolio-api. */
public record GitHubRepoRef(String owner, String name) {

    private static final Pattern OWNER = Pattern.compile("^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$");
    private static final Pattern NAME = Pattern.compile("^[A-Za-z0-9._-]{1,100}$");
    private static final Pattern URL = Pattern.compile(
            "^https://(?:www\\.)?github\\.com/([^/?#]+)/([^/?#]+?)(?:\\.git)?(?:[/?#].*)?$", Pattern.CASE_INSENSITIVE);

    public GitHubRepoRef {
        if (owner == null || !OWNER.matcher(owner).matches()) {
            throw new DomainValidationException("repoUrl", "Not a valid GitHub owner: " + owner);
        }
        if (name == null || !NAME.matcher(name).matches() || name.equals(".") || name.equals("..")) {
            throw new DomainValidationException("repoUrl", "Not a valid GitHub repository name: " + name);
        }
    }

    /**
     * Accepts the link you copy from the browser: https://github.com/owner/repo, with or without .git,
     * a trailing slash or a deeper path such as /tree/main.
     */
    public static GitHubRepoRef parse(String url) {
        if (url == null || url.isBlank()) {
            throw new DomainValidationException("repoUrl", "GitHub link is required");
        }
        Matcher m = URL.matcher(url.trim());
        if (!m.matches()) {
            throw new DomainValidationException("repoUrl", "Not a GitHub repository link: " + url.trim());
        }
        return new GitHubRepoRef(m.group(1), m.group(2));
    }

    public URI htmlUrl() {
        return URI.create("https://github.com/" + owner + "/" + name);
    }

    @Override
    public String toString() {
        return owner + "/" + name;
    }
}
