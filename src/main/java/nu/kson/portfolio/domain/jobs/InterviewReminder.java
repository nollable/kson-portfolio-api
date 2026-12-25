package nu.kson.portfolio.domain.jobs;

import java.time.Instant;

/** An interview that is about to start and has not been reminded about yet. */
public record InterviewReminder(long interviewId, String company, String role, String kind, String place,
                                Instant startsAt, Kind reminder) {

    public enum Kind {
        DAY_BEFORE, HOUR_BEFORE
    }
}
