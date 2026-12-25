package nu.kson.portfolio.application.jobs.port.in;

public interface InterviewReminderUseCase {

    /** Sends the reminders that are due. Returns how many were sent. */
    int sendDue();
}
