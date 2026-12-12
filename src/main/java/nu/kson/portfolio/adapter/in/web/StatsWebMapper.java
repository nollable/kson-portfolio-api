package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.stats.LabelCount;
import nu.kson.portfolio.domain.stats.StatsSummary;

import java.util.List;

final class StatsWebMapper {

    private StatsWebMapper() {
    }

    static StatsResponse toResponse(StatsSummary summary) {
        return new StatsResponse(summary.from(), summary.to(), summary.totalVisits(), summary.totalClicks(),
                summary.days().stream().map(d -> new StatsResponse.Day(d.day(), d.visits(), d.clicks())).toList(),
                counts(summary.clicks()), counts(summary.os()), counts(summary.browsers()), counts(summary.devices()),
                counts(summary.referrers()));
    }

    private static List<StatsResponse.Count> counts(List<LabelCount> labels) {
        return labels.stream().map(l -> new StatsResponse.Count(l.label(), l.count())).toList();
    }
}
