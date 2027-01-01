package nu.kson.portfolio.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

/**
 * The Cloudflare Access login in front of /api/admin.
 *
 * @param enabled   false lets everyone in, for local development only
 * @param teamUrl   https://<team>.cloudflareaccess.com, which is also the issuer of the tokens
 * @param audiences the AUD tag of each Access application that covers /api/admin
 */
@ConfigurationProperties("admin.access")
public record AdminAccessProperties(Boolean enabled, String teamUrl, List<String> audiences) {

    public AdminAccessProperties {
        enabled = enabled == null || enabled;
        teamUrl = teamUrl == null ? "" : teamUrl.trim().replaceAll("/+$", "");
        audiences = audiences == null ? List.of()
                : audiences.stream().map(String::trim).filter(audience -> !audience.isEmpty()).toList();
    }

    boolean isConfigured() {
        return !teamUrl.isEmpty() && !audiences.isEmpty();
    }
}
