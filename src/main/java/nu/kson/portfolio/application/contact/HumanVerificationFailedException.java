package nu.kson.portfolio.application.contact;

public class HumanVerificationFailedException extends RuntimeException {

    public HumanVerificationFailedException() {
        super("The captcha check failed. Reload the page and try again.");
    }
}
