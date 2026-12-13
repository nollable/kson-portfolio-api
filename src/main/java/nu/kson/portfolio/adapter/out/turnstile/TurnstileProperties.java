package nu.kson.portfolio.adapter.out.turnstile;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.net.URI;
import java.time.Duration;

/**
 * Cloudflare Turnstile for the contact form. Optional: without a secret no check is made.
 *
 * @param secret  the widget's secret key (TURNSTILE_SECRET)
 * @param baseUrl Cloudflare's API, replaced in tests
 */
@ConfigurationProperties("contact.turnstile")
public record TurnstileProperties(String secret, URI baseUrl, Duration timeout) {

    public TurnstileProperties {
        secret = secret == null ? "" : secret.trim();
        baseUrl = baseUrl == null ? URI.create("https://challenges.cloudflare.com") : baseUrl;
        timeout = timeout == null ? Duration.ofSeconds(5) : timeout;
    }
}
