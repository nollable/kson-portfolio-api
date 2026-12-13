package nu.kson.portfolio.application.stats;

import nu.kson.portfolio.application.stats.port.in.WeeklyReportUseCase;
import nu.kson.portfolio.application.stats.port.out.EventStore;
import nu.kson.portfolio.application.stats.port.out.WeeklyReportSender;
import nu.kson.portfolio.application.visitor.port.out.VisitorCounter;
import nu.kson.portfolio.domain.stats.StatsSummary;
import nu.kson.portfolio.domain.stats.WeeklyReport;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;

/** Builds the week from the same queries as the admin page, so the mail and the page always agree. */
public class WeeklyReportService implements WeeklyReportUseCase {

    private final EventStore events;
    private final VisitorCounter visitors;
    private final WeeklyReportSender sender;
    private final Clock clock;
    private final ZoneId zone;

    public WeeklyReportService(EventStore events, VisitorCounter visitors, WeeklyReportSender sender, Clock clock,
                               ZoneId zone) {
        this.events = events;
        this.visitors = visitors;
        this.sender = sender;
        this.clock = clock;
        this.zone = zone;
    }

    @Override
    public Result sendLastWeek() {
        WeeklyReport report = lastWeek();
        return new Result(report.from(), report.to(), sender.send(report));
    }

    /** The last full week. previous(SUNDAY) never gives today, so a Sunday gets the week before. */
    WeeklyReport lastWeek() {
        LocalDate today = LocalDate.ofInstant(clock.instant(), zone);
        LocalDate to = today.with(TemporalAdjusters.previous(DayOfWeek.SUNDAY));
        LocalDate from = to.minusDays(6);
        StatsSummary summary = events.summarize(from, to)
                .withEmptyDaysFilled()
                .withPrevious(events.totals(from.minusDays(7), from.minusDays(1)));
        return new WeeklyReport(from, to, summary, visitors.current());
    }
}
