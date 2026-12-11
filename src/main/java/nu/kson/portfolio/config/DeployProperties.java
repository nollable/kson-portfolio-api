package nu.kson.portfolio.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

/** @param cacheTtl how long the deploy history is served before GitHub is asked again */
@ConfigurationProperties("deploys")
public record DeployProperties(Duration cacheTtl) {

    public DeployProperties {
        cacheTtl = cacheTtl == null ? Duration.ofMinutes(5) : cacheTtl;
    }
}
