package nu.kson.portfolio.adapter.in.web;

/** Body for marking a message read (true) or unread (false). Boolean, so a missing value can be rejected. */
public record ContactReadRequest(Boolean read) {
}
