package nu.kson.portfolio.domain.stats;

/** A label with a count, e.g. ("Android", 12) or ("contact:linkedin", 3). */
public record LabelCount(String label, long count) {
}
