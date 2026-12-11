package nu.kson.portfolio.application.visitor;

import nu.kson.portfolio.application.visitor.port.in.VisitorCountUseCase;
import nu.kson.portfolio.application.visitor.port.out.VisitorCounter;

/** Thin on purpose: the counting itself is one atomic SQL statement in the persistence adapter. */
public class VisitorService implements VisitorCountUseCase {

    private final VisitorCounter counter;

    public VisitorService(VisitorCounter counter) {
        this.counter = counter;
    }

    @Override
    public long registerVisit() {
        return counter.increment();
    }

    @Override
    public long currentCount() {
        return counter.current();
    }
}
