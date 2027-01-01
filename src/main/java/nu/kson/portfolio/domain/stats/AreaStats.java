package nu.kson.portfolio.domain.stats;

import java.util.List;

/**
 * What happened in one part of the site. Visitors are counted once per tab session and day, like the clicks.
 *
 * @param reached          visitors who saw the area or clicked something in it
 * @param clickers         visitors who clicked at least one thing in it
 * @param previousClickers clickers in the period just before
 * @param clicks           clicks per target, most first
 */
public record AreaStats(SiteArea area, long reached, long clickers, long previousClickers, List<LabelCount> clicks) {

    public AreaStats {
        clicks = List.copyOf(clicks);
    }

    /** The same areas with the clickers of the earlier period filled in. */
    public static List<AreaStats> compared(List<AreaStats> current, List<AreaStats> previous) {
        return current.stream()
                .map(now -> new AreaStats(now.area(), now.reached(), now.clickers(), previous.stream()
                        .filter(before -> before.area() == now.area())
                        .mapToLong(AreaStats::clickers).sum(), now.clicks()))
                .toList();
    }
}
