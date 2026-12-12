package nu.kson.portfolio.adapter.out.github;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.net.URI;
import java.time.Duration;

/**
 * For "Hämta från GitHub" in the admin project form.
 *
 * @param token    optional; without one GitHub allows 60 requests an hour per IP
 * @param cacheTtl how long an answer is reused before GitHub is asked again
 */
@ConfigurationProperties("projects.github")
public record GitHubRepoProperties(URI baseUrl, String token, Duration timeout, Duration cacheTtl) {

    public GitHubRepoProperties {
        baseUrl = baseUrl == null ? URI.create("https://api.github.com") : baseUrl;
        timeout = timeout == null ? Duration.ofSeconds(5) : timeout;
        cacheTtl = cacheTtl == null ? Duration.ofMinutes(10) : cacheTtl;
    }
}
