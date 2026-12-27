package nu.kson.portfolio.domain.jobs;

/** Where a job application stands. GHOSTED is also what SENT turns into after a time without an answer. */
public enum JobStatus {
    SENT, REPLIED, INTERVIEW, OFFER, REJECTED, GHOSTED, WITHDRAWN;

    /** The company has answered. A no is an answer too. */
    public boolean isReply() {
        return this == REPLIED || this == INTERVIEW || this == OFFER || this == REJECTED;
    }
}
