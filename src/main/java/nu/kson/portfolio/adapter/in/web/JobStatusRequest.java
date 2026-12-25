package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.jobs.JobStatus;

import java.time.LocalDate;

/** @param on null means today */
public record JobStatusRequest(JobStatus status, LocalDate on, String note) {
}
