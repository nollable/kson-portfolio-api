package nu.kson.portfolio.adapter.in.web;

import java.time.LocalDate;
import java.util.List;

/** The last 140 days in Swedish time, oldest first, today included. A day without deploys has count 0. */
public record DeployCalendarResponse(List<Day> days) {

    public record Day(LocalDate day, int count) {
    }
}
