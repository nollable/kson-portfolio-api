package nu.kson.portfolio.application.deploy.port.out;

public class DeployReadException extends RuntimeException {
    public DeployReadException(String message, Throwable cause) {
        super(message, cause);
    }
}
