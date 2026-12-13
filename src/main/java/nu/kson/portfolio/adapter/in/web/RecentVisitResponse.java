package nu.kson.portfolio.adapter.in.web;

import java.time.Instant;
import java.util.List;

/** One visitor's day. Nothing here can identify the visitor: no hash, no IP. */
public record RecentVisitResponse(Instant firstSeen, Instant lastSeen, String referrer, String campaign,
                                  String country, String region, String city, String os, String browser,
                                  String device, List<String> pages, List<String> sections, List<String> clicks) {
}
