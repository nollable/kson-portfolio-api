package nu.kson.portfolio.domain.stats;

import java.time.Instant;
import java.util.List;

/**
 * What happened on one tracked link during the period.
 *
 * @param visits    visitors per day who came in on the link
 * @param lastVisit the latest of those visits
 * @param places    cities (or countries when the city is unknown) the visits came from
 * @param clicks    what those visitors clicked, the same day
 */
public record CampaignStats(String code, long visits, Instant lastVisit, List<String> places, List<LabelCount> clicks) {

    public CampaignStats {
        places = List.copyOf(places);
        clicks = List.copyOf(clicks);
    }
}
