package nu.kson.portfolio.domain.stats;

import java.time.Instant;
import java.util.List;

/**
 * Everything one browser tab did on one day, for the admin's list of recent visits. Tabs are told apart by
 * the session id the browser sends; rows without one fall back to the IP, and only within a day, since the
 * salt behind the hash changes every day.
 *
 * @param firstSeen the first event that day
 * @param lastSeen  the latest first-of-its-kind event that day; repeats are not stored
 */
public record RecentVisit(Instant firstSeen, Instant lastSeen, String referrer, String campaign, Location location,
                          String os, String browser, String device, List<String> pages, List<String> sections,
                          List<String> clicks) {

    public RecentVisit {
        location = location == null ? Location.UNKNOWN : location;
        pages = List.copyOf(pages);
        sections = List.copyOf(sections);
        clicks = List.copyOf(clicks);
    }
}
