package nu.kson.portfolio.application.jobs.port.out;

import nu.kson.portfolio.domain.jobs.InterviewReminder;

public interface InterviewNotifier {

    /** False when notices are not set up. */
    boolean enabled();

    /** False when it could not be sent, and should be tried again. */
    boolean remind(InterviewReminder reminder);
}
