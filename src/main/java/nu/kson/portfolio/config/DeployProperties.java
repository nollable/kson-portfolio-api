package nu.kson.portfolio.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

/**
 * @param cacheTtl how long the deploy history is served before GitHub is asked again
 * @param count    how many of the latest deploys the API answers with, 1 to 100
 */
@ConfigurationProperties("deploys")
public record DeployProperties(Duration cacheTtl, Integer count) {

    public DeployProperties {
        cacheTtl = cacheTtl == null ? Duration.ofMinutes(5) : cacheTtl;
        count = count == null ? 8 : Math.max(1, Math.min(100, count));
    }
}
