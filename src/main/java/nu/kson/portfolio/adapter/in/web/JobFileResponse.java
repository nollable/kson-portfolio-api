package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.jobs.port.in.JobApplicationUseCase.JobFile;
import nu.kson.portfolio.domain.jobs.JobStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** One application with its history, oldest first, and its interviews. */
public record JobFileResponse(JobResponse job, List<Event> events, List<Interview> interviews) {

    public record Event(long id, JobStatus status, LocalDate on, String note) {
    }

    public record Interview(long id, Instant startsAt, String kind, String place, String notes) {
    }

    static JobFileResponse from(JobFile file) {
        return new JobFileResponse(JobResponse.from(file.view(), true),
                file.events().stream().map(e -> new Event(e.id(), e.status(), e.on(), e.note())).toList(),
                file.interviews().stream().map(i -> new Interview(i.id(), i.details().startsAt(), i.details().kind(),
                        i.details().place(), i.details().notes())).toList());
    }
}
