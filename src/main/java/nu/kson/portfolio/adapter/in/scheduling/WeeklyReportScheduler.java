package nu.kson.portfolio.adapter.in.scheduling;

import nu.kson.portfolio.application.stats.port.in.WeeklyReportUseCase;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Mails last week's statistics every Monday at 08:00 in the statistics time zone.
 * Off with stats.weekly-report.enabled=false, the time is stats.weekly-report.cron.
 */
@Component
@ConditionalOnProperty(prefix = "stats.weekly-report", name = "enabled", havingValue = "true", matchIfMissing = true)
public class WeeklyReportScheduler {

    private static final Logger log = LoggerFactory.getLogger(WeeklyReportScheduler.class);

    private final WeeklyReportUseCase reports;

    public WeeklyReportScheduler(WeeklyReportUseCase reports) {
        this.reports = reports;
    }

    @Scheduled(cron = "${stats.weekly-report.cron:0 0 8 * * MON}", zone = "${stats.zone:Europe/Stockholm}")
    public void send() {
        try {
            WeeklyReportUseCase.Result result = reports.sendLastWeek();
            if (result.sent()) {
                log.info("Weekly report for {} to {} sent", result.from(), result.to());
            } else {
                log.info("Mail is not configured, no weekly report sent");
            }
        } catch (RuntimeException e) {
            log.warn("Could not send the weekly report: {}", e.getMessage());
        }
    }
}
