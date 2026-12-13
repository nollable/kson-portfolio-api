package nu.kson.portfolio.application.stats.port.in;

import java.time.LocalDate;

public interface WeeklyReportUseCase {

    /**
     * Mails the statistics for the last full week, Monday to Sunday. On a Monday that is the week
     * that ended yesterday. Not sent, without an error, when mail is not configured.
     */
    Result sendLastWeek();

    record Result(LocalDate from, LocalDate to, boolean sent) {
    }
}
