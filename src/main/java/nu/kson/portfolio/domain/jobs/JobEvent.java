package nu.kson.portfolio.domain.jobs;

import java.time.LocalDate;

/** One status change in an application's history. */
public record JobEvent(long id, JobStatus status, LocalDate on, String note) {

    public static final int MAX_NOTE = 500;

    public JobEvent {
        note = JobText.optional("note", note, MAX_NOTE);
    }
}
