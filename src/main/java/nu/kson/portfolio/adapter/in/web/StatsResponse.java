package nu.kson.portfolio.adapter.in.web;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** The first fields are the original response; everything added later is in details. */
public record StatsResponse(LocalDate from, LocalDate to, long totalVisits, long totalClicks, List<Day> days,
                            List<Count> clicks, List<Count> os, List<Count> browsers, List<Count> devices,
                            List<Count> referrers, Details details) {

    public record Day(LocalDate day, long visits, long clicks) {
    }

    public record Count(String label, long count) {
    }

    /**
     * @param lastSeen the latest event ever, any kind, or null
     * @param bestDay  the day with the most visitors ever, or null
     * @param areas    what happened in each part of the site
     */
    public record Details(List<Count> pages, List<Count> sections, List<Count> countries, List<Count> cities,
                          List<Campaign> campaigns, List<Hour> hours, Totals current, Totals previous,
                          Instant lastSeen, DayVisits bestDay, List<Area> areas) {
    }

    /**
     * @param id               GARAGE, PROJECTS, CONTACT, HOMELAB or START
     * @param reached          visitors who saw the area or clicked something in it
     * @param clickers         visitors who clicked at least one thing in it
     * @param previousClickers clickers in the period just before
     */
    public record Area(String id, long reached, long clickers, long previousClickers, List<Count> clicks) {
    }

    public record DayVisits(LocalDate day, long visits) {
    }

    /**
     * @param weekday 1 = Monday to 7 = Sunday
     * @param days    the days with visits in that hour, newest first
     */
    public record Hour(int weekday, int hour, long count, List<DayVisits> days) {
    }

    /**
     * @param clickers visitors per day who clicked at least one thing
     * @param messages messages sent through the contact form
     */
    public record Totals(long visits, long clicks, long clickers, long messages) {
    }

    public record Campaign(String code, long visits, Instant lastVisit, List<String> places, List<Count> clicks) {
    }
}
