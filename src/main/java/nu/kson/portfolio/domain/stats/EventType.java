package nu.kson.portfolio.domain.stats;

public enum EventType {
    /** A page load, counted at most once per visitor and day. */
    VISIT,
    /** A click on a tracked button or link. */
    CLICK
}
