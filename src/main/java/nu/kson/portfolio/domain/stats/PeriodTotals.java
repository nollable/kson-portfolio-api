package nu.kson.portfolio.domain.stats;

/**
 * @param visits   visitors per day, summed
 * @param clicks   clicks, each counted once per visitor, target and day
 * @param clickers visitors per day who clicked at least one thing
 */
public record PeriodTotals(long visits, long clicks, long clickers) {

    public static final PeriodTotals EMPTY = new PeriodTotals(0, 0, 0);
}
