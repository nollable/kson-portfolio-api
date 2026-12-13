package nu.kson.portfolio.application.stats.port.out;

import nu.kson.portfolio.domain.stats.WeeklyReport;

public interface WeeklyReportSender {

    /** False when there is nowhere to send it. A failed send throws. */
    boolean send(WeeklyReport report);
}
