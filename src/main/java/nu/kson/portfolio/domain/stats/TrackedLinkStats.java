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
 */
public record TrackedLinkStats(TrackedLink link, long visits, Instant lastVisit, List<String> places,
                               List<LabelCount> clicks) {

    public TrackedLinkStats {
        places = List.copyOf(places);
        clicks = List.copyOf(clicks);
    }
}
