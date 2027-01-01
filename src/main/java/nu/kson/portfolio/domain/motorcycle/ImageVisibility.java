package nu.kson.portfolio.domain.motorcycle;

/** Where a photo is shown to visitors. Admin always sees all of them. */
public enum ImageVisibility {
    /** On the motorcycle's page, among all the photos and in the log. */
    FEATURED,
    /** Among all the photos and in the log. */
    NORMAL,
    /** Nowhere, not even in the log entries that use it. */
    HIDDEN
}
