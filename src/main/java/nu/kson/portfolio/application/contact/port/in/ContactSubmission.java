package nu.kson.portfolio.application.contact.port.in;

/**
 * What the contact form sent, as the web adapter received it. Not validated yet.
 *
 * @param honeypot       a field that is hidden from people; anything in it means a bot filled in the form
 * @param turnstileToken the Cloudflare Turnstile token, or null when the widget is not used
 * @param clientIp       the visitor's IP, used for the rate limit and Turnstile, never stored
 */
public record ContactSubmission(String name, String email, String subject, String message, String company,
                                String honeypot, String turnstileToken, String clientIp) {
}
