package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.stats.LabelCount;
import nu.kson.portfolio.domain.stats.PeriodTotals;
import nu.kson.portfolio.domain.stats.RecentVisit;
import nu.kson.portfolio.domain.stats.StatsDetails;
import nu.kson.portfolio.domain.stats.StatsSummary;

import java.util.List;

final class StatsWebMapper {

    private StatsWebMapper() {
    }

    static StatsResponse toResponse(StatsSummary summary) {
        return new StatsResponse(summary.from(), summary.to(), summary.totalVisits(), summary.totalClicks(),
                summary.days().stream().map(d -> new StatsResponse.Day(d.day(), d.visits(), d.clicks())).toList(),
                counts(summary.clicks()), counts(summary.os()), counts(summary.browsers()), counts(summary.devices()),
                counts(summary.referrers()), details(summary.details()));
    }

    static RecentVisitResponse toResponse(RecentVisit v) {
        return new RecentVisitResponse(v.firstSeen(), v.lastSeen(), v.referrer(), v.campaign(),
                v.location().country(), v.location().region(), v.location().city(), v.os(), v.browser(), v.device(),
                v.pages(), v.sections(), v.clicks());
    }

    private static StatsResponse.Details details(StatsDetails d) {
        return new StatsResponse.Details(counts(d.pages()), counts(d.sections()), counts(d.countries()),
                counts(d.cities()),
                d.campaigns().stream().map(c -> new StatsResponse.Campaign(c.code(), c.visits(), c.lastVisit(),
                        c.places(), counts(c.clicks()))).toList(),
                d.hours().stream().map(h -> new StatsResponse.Hour(h.weekday(), h.hour(), h.count())).toList(),
                totals(d.current()), totals(d.previous()), d.lastSeen());
    }

    private static StatsResponse.Totals totals(PeriodTotals t) {
        return new StatsResponse.Totals(t.visits(), t.clicks(), t.clickers());
    }

    private static List<StatsResponse.Count> counts(List<LabelCount> labels) {
        return labels.stream().map(l -> new StatsResponse.Count(l.label(), l.count())).toList();
    }
}
