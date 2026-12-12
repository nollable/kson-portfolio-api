package nu.kson.portfolio.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.ZoneId;
import java.util.List;

/**
 * @param zone         the time zone that decides when a day starts, for dedup and the daily salt
 * @param maxDays      the longest period the admin statistics can show
 * @param clickTargets the targets that are counted; an entry ending in * allows a whole prefix
 */
@ConfigurationProperties("stats")
public record StatsProperties(String zone, Integer maxDays, List<String> clickTargets) {

    public StatsProperties {
        zone = zone == null || zone.isBlank() ? "Europe/Stockholm" : zone;
        maxDays = maxDays == null ? 90 : maxDays;
        clickTargets = clickTargets == null ? List.of() : List.copyOf(clickTargets);
    }

    public ZoneId zoneId() {
        return ZoneId.of(zone);
    }
}
