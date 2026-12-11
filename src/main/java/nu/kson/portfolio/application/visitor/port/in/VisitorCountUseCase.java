package nu.kson.portfolio.application.visitor.port.in;

public interface VisitorCountUseCase {

    /** Counts one more visit and returns the new total. */
    long registerVisit();

    /** The total, without counting. */
    long currentCount();
}
