package nu.kson.portfolio.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

/**
 * The machines' uptime history. The sampler's own settings (enabled, interval-ms, initial-delay-ms)
 * are read by UptimeSampler directly.
 *
 * @param retention how long samples are kept
 * @param maxDays   the most days the API answers for
 * @param metricRetention how long CPU, memory and temperature samples are kept
 */
@ConfigurationProperties("homelab.uptime")
public record UptimeProperties(Duration retention, Integer maxDays, Duration metricRetention) {

    public UptimeProperties {
        retention = retention == null ? Duration.ofDays(90) : retention;
        maxDays = maxDays == null ? 90 : maxDays;
        metricRetention = metricRetention == null ? Duration.ofDays(7) : metricRetention;
    }
}
