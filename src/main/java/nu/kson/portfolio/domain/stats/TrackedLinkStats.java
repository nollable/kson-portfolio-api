package nu.kson.portfolio.domain.stats;

import java.time.Instant;
import java.util.List;

/**
 * A tracked link and everything that happened on it, all time.
 *
 * @param visits    visitors per day who came in on the link
 * @param lastVisit null when nobody has opened it
 * @param places    cities (or countries when the city is unknown) the visits came from
 * @param clicks    what those visitors clicked, the same day
 * @param days      visitors per day on the link, oldest first; days without visits are left out
 */
public record TrackedLinkStats(TrackedLink link, long visits, Instant lastVisit, List<String> places,
                               List<LabelCount> clicks, List<DayVisits> days) {

    public TrackedLinkStats {
        places = List.copyOf(places);
        clicks = List.copyOf(clicks);
        days = days == null ? List.of() : List.copyOf(days);
    }

    /** Without the days. */
    public TrackedLinkStats(TrackedLink link, long visits, Instant lastVisit, List<String> places,
                            List<LabelCount> clicks) {
        this(link, visits, lastVisit, places, clicks, List.of());
    }
}
