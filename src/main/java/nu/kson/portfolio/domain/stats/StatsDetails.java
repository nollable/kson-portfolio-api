package nu.kson.portfolio.domain.stats;

import java.time.Instant;
import java.util.List;

/**
 * The parts of the statistics added after the first version.
 *
 * @param pages     page views per page, once per visitor and day
 * @param sections  how many visitors scrolled each part of the start page into view
 * @param countries visits per country
 * @param cities    visits per city, labelled "City, CC"
 * @param campaigns the tracked links, latest visit first
 * @param hours     visits per weekday and hour; hours without visits are left out
 * @param current   totals for the period
 * @param previous  totals for the period just before, as long as this one
 * @param lastSeen  the latest event of any kind ever, null before the first
 * @param bestDay   the day with the most visitors ever, null before the first visit
 * @param areas     what happened in each part of the site
 */
public record StatsDetails(List<LabelCount> pages, List<LabelCount> sections, List<LabelCount> countries,
                           List<LabelCount> cities, List<CampaignStats> campaigns, List<HourCount> hours,
                           PeriodTotals current, PeriodTotals previous, Instant lastSeen, DayVisits bestDay,
                           List<AreaStats> areas) {

    public static final StatsDetails EMPTY = new StatsDetails(List.of(), List.of(), List.of(), List.of(), List.of(),
            List.of(), PeriodTotals.EMPTY, PeriodTotals.EMPTY, null, null, List.of());

    public StatsDetails {
        pages = List.copyOf(pages);
        sections = List.copyOf(sections);
        countries = List.copyOf(countries);
        cities = List.copyOf(cities);
        campaigns = List.copyOf(campaigns);
        hours = List.copyOf(hours);
        areas = List.copyOf(areas);
        current = current == null ? PeriodTotals.EMPTY : current;
        previous = previous == null ? PeriodTotals.EMPTY : previous;
    }

    /** Without the best day and the areas. */
    public StatsDetails(List<LabelCount> pages, List<LabelCount> sections, List<LabelCount> countries,
                        List<LabelCount> cities, List<CampaignStats> campaigns, List<HourCount> hours,
                        PeriodTotals current, PeriodTotals previous, Instant lastSeen) {
        this(pages, sections, countries, cities, campaigns, hours, current, previous, lastSeen, null, List.of());
    }

    public StatsDetails withPrevious(PeriodTotals totals) {
        return new StatsDetails(pages, sections, countries, cities, campaigns, hours, current, totals, lastSeen, bestDay,
                areas);
    }

    public StatsDetails withAreas(List<AreaStats> stats) {
        return new StatsDetails(pages, sections, countries, cities, campaigns, hours, current, previous, lastSeen, bestDay,
                stats);
    }
}
