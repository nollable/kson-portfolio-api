package nu.kson.portfolio.adapter.out.turnstile;

/** The part of siteverify's answer that matters. */
public record TurnstileResponse(boolean success) {
}
