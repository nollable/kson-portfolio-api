package nu.kson.portfolio.application.contact.port.out;

/** Checks a captcha token, Cloudflare Turnstile in production. */
public interface HumanVerifier {

    /** False when no secret is configured: then every submission is let through without a check. */
    boolean enabled();

    /** True only when the token is valid. A missing token, or the service not answering, gives false. */
    boolean verify(String token, String clientIp);
}
