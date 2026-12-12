package nu.kson.portfolio.application.project.port.out;

/** GitHub could not be reached, answered with an error, or the rate limit is used up. */
public class RepoInfoUnavailableException extends RuntimeException {
    public RepoInfoUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }
}
