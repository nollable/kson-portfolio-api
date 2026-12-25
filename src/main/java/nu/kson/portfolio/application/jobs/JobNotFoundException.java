package nu.kson.portfolio.application.jobs;

public class JobNotFoundException extends RuntimeException {

    public JobNotFoundException(String what, long id) {
        super("No " + what + " with id " + id);
    }
}
