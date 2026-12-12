package nu.kson.portfolio.adapter.in.web;

import java.time.Instant;

/** @param updatedAt null when there is no CV */
public record CvStatusResponse(boolean available, Instant updatedAt) {
}
