package nu.kson.portfolio.application.contact;

import java.time.Duration;

public class ContactRateLimitedException extends RuntimeException {

    private final Duration retryAfter;

    public ContactRateLimitedException(Duration retryAfter) {
        super("Too many messages. Try again later.");
        this.retryAfter = retryAfter;
    }

    public Duration getRetryAfter() {
        return retryAfter;
    }
}
