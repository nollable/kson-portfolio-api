package nu.kson.portfolio.application.jobs;

import nu.kson.portfolio.application.jobs.port.in.InterviewReminderUseCase;
import nu.kson.portfolio.application.jobs.port.out.InterviewNotifier;
import nu.kson.portfolio.application.jobs.port.out.JobApplicationStore;
import nu.kson.portfolio.domain.jobs.InterviewReminder;

import java.time.Clock;

/** A reminder is marked as sent only once it has gone out, so a failed one is tried again next time. */
public class InterviewReminderService implements InterviewReminderUseCase {

    private final JobApplicationStore store;
    private final InterviewNotifier notifier;
    private final Clock clock;

    public InterviewReminderService(JobApplicationStore store, InterviewNotifier notifier, Clock clock) {
        this.store = store;
        this.notifier = notifier;
        this.clock = clock;
    }

    @Override
    public int sendDue() {
        if (!notifier.enabled()) {
            return 0;
        }
        int sent = 0;
        for (InterviewReminder reminder : store.dueReminders(clock.instant())) {
            if (notifier.remind(reminder)) {
                store.markReminded(reminder);
                sent++;
            }
        }
        return sent;
    }
}
