package nu.kson.portfolio.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.ZoneId;
import java.util.List;

/**
 * @param zone         the time zone that decides when a day starts, for dedup and the daily salt
 * @param maxDays      the longest period the admin statistics can show
 * @param clickTargets   the click targets that are counted; an entry ending in * allows a whole prefix
 * @param pageTargets    the page views that are counted, same rules
 * @param sectionTargets the start page sections that are counted, same rules
 */
@ConfigurationProperties("stats")
public record StatsProperties(String zone, Integer maxDays, List<String> clickTargets, List<String> pageTargets,
                              List<String> sectionTargets) {

    public StatsProperties {
        zone = zone == null || zone.isBlank() ? "Europe/Stockholm" : zone;
        maxDays = maxDays == null ? 90 : maxDays;
        clickTargets = clickTargets == null ? List.of() : List.copyOf(clickTargets);
        pageTargets = pageTargets == null ? List.of() : List.copyOf(pageTargets);
        sectionTargets = sectionTargets == null ? List.of() : List.copyOf(sectionTargets);
    }

    public ZoneId zoneId() {
        return ZoneId.of(zone);
    }
}
