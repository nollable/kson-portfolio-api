package nu.kson.portfolio.domain.jobs;

/** Where a job application stands. GHOSTED is also what SENT turns into after a time without an answer. */
public enum JobStatus {
    SENT, REPLIED, INTERVIEW, OFFER, REJECTED, GHOSTED, WITHDRAWN
}
