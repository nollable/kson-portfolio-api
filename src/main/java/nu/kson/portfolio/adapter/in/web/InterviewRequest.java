package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.jobs.InterviewDetails;

import java.time.Instant;

public record InterviewRequest(Instant startsAt, String kind, String place, String notes) {

    InterviewDetails toDetails() {
        return new InterviewDetails(startsAt, kind, place, notes);
    }
}
