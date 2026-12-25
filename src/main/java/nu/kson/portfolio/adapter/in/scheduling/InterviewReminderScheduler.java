package nu.kson.portfolio.adapter.in.scheduling;

import nu.kson.portfolio.application.jobs.port.in.InterviewReminderUseCase;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Looks for interviews to remind about every five minutes. Off with jobs.reminders.enabled=false. */
@Component
@ConditionalOnProperty(prefix = "jobs.reminders", name = "enabled", havingValue = "true", matchIfMissing = true)
public class InterviewReminderScheduler {

    private static final Logger log = LoggerFactory.getLogger(InterviewReminderScheduler.class);

    private final InterviewReminderUseCase reminders;

    public InterviewReminderScheduler(InterviewReminderUseCase reminders) {
        this.reminders = reminders;
    }

    @Scheduled(initialDelayString = "${jobs.reminders.initial-delay-ms:60000}",
            fixedDelayString = "${jobs.reminders.interval-ms:300000}")
    public void remind() {
        try {
            int sent = reminders.sendDue();
            if (sent > 0) {
                log.info("Sent {} interview reminders", sent);
            }
        } catch (RuntimeException e) {
            log.warn("Could not send interview reminders: {}", e.getMessage());
        }
    }
}
