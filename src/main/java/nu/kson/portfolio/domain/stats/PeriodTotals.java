package nu.kson.portfolio.domain.stats;

/**
 * @param visits   visitors per day, summed
 * @param clicks   clicks, each counted once per visitor, target and day
 * @param clickers visitors per day who clicked at least one thing
 * @param messages messages sent through the contact form
 */
public record PeriodTotals(long visits, long clicks, long clickers, long messages) {

    public static final PeriodTotals EMPTY = new PeriodTotals(0, 0, 0, 0);

    /** Without contact messages. */
    public PeriodTotals(long visits, long clicks, long clickers) {
        this(visits, clicks, clickers, 0);
    }
}
