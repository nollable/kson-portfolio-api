package nu.kson.portfolio.adapter.in.web;

/**
 * The contact form's body.
 *
 * @param website        the honeypot: hidden from people, so it should always arrive empty
 * @param turnstileToken optional, only when the Turnstile widget is on the page
 */
public record ContactRequest(String name, String email, String subject, String message, String company,
                             String website, String turnstileToken) {
}
