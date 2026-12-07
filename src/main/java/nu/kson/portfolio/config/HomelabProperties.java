package nu.kson.portfolio.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

/**
 * @param cacheTtl     how long a summary is served before the sources are read again
 * @param fetchTimeout total time limit for reading all sources in one refresh
 */
@ConfigurationProperties("homelab")
public record HomelabProperties(Duration cacheTtl, Duration fetchTimeout) {

    public HomelabProperties {
        cacheTtl = cacheTtl == null ? Duration.ofSeconds(30) : cacheTtl;
        fetchTimeout = fetchTimeout == null ? Duration.ofSeconds(5) : fetchTimeout;
    }
}
