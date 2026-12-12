package nu.kson.portfolio.adapter.in.web;

import java.time.LocalDate;
import java.util.List;

public record StatsResponse(LocalDate from, LocalDate to, long totalVisits, long totalClicks, List<Day> days,
                            List<Count> clicks, List<Count> os, List<Count> browsers, List<Count> devices,
                            List<Count> referrers) {

    public record Day(LocalDate day, long visits, long clicks) {
    }

    public record Count(String label, long count) {
    }
}
