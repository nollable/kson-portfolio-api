package nu.kson.portfolio.adapter.in.web;

import java.time.LocalDate;

/** @param sentOn the day the application was sent, optional */
public record TrackedLinkRequest(String company, String role, LocalDate sentOn) {
}
