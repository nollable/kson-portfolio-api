package nu.kson.portfolio.adapter.in.web;

/** Both are optional. A missing or blank one is removed. */
public record SiteVersionRequest(String name, String comment) {
}
