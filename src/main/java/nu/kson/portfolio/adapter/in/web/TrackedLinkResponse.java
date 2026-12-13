package nu.kson.portfolio.adapter.in.web;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record TrackedLinkResponse(String code, String company, String role, LocalDate sentOn, Instant createdAt,
                                  long visits, Instant lastVisit, List<String> places,
                                  List<StatsResponse.Count> clicks, List<StatsResponse.DayVisits> days) {
}
