package nu.kson.portfolio.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

/**
 * The contact form's rate limit, per client IP. Mail and Turnstile have their own properties
 * next to their adapters (contact.mail, contact.turnstile).
 *
 * @param rateLimit  how many messages one IP may send within rateWindow
 * @param rateWindow the length of the sliding window
 */
@ConfigurationProperties("contact")
public record ContactProperties(Integer rateLimit, Duration rateWindow) {

    public ContactProperties {
        rateLimit = rateLimit == null ? 3 : rateLimit;
        rateWindow = rateWindow == null ? Duration.ofHours(1) : rateWindow;
    }
}
