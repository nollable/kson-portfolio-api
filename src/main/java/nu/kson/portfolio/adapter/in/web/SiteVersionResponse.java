package nu.kson.portfolio.adapter.in.web;

import java.time.Instant;

public record SiteVersionResponse(long id, Instant publishedAt, String name, String comment) {
}
