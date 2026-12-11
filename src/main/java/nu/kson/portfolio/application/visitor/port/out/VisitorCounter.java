package nu.kson.portfolio.application.visitor.port.out;

public interface VisitorCounter {

    /** Adds one atomically and returns the new total. */
    long increment();

    long current();
}
