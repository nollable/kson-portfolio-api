package nu.kson.portfolio.application.visitor.port.in;

import nu.kson.portfolio.domain.stats.ClientRequest;

public interface VisitorCountUseCase {

    /**
     * Counts the visit if it is the visitor's first today, and returns the total.
     * A repeat visit or a bot gets the total without counting.
     */
    long registerVisit(ClientRequest request);

    /** The total, without counting. */
    long currentCount();
}
