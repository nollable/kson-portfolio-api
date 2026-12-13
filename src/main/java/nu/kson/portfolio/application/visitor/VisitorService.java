package nu.kson.portfolio.application.visitor;

import nu.kson.portfolio.application.stats.LinkOpenListener;
import nu.kson.portfolio.application.stats.VisitorIdentifier;
import nu.kson.portfolio.application.visitor.port.in.VisitorCountUseCase;
import nu.kson.portfolio.application.visitor.port.out.VisitorCounter;
import nu.kson.portfolio.domain.stats.ClientRequest;
import nu.kson.portfolio.domain.stats.EventTarget;
import nu.kson.portfolio.domain.stats.EventType;

/**
 * Thin on purpose: the dedup and the counting are one atomic SQL statement in the persistence
 * adapter. The visit uses the same once per visitor and day rule as the click statistics.
 */
public class VisitorService implements VisitorCountUseCase {

    private final VisitorCounter counter;
    private final VisitorIdentifier identifier;
    private final LinkOpenListener links;

    public VisitorService(VisitorCounter counter, VisitorIdentifier identifier, LinkOpenListener links) {
        this.counter = counter;
        this.identifier = identifier;
        this.links = links;
    }

    public VisitorService(VisitorCounter counter, VisitorIdentifier identifier) {
        this(counter, identifier, LinkOpenListener.NONE);
    }

    @Override
    public long registerVisit(ClientRequest request) {
        return identifier.identify(request)
                .map(visitor -> {
                    long total = counter.incrementIfFirstVisit(visitor.event(EventType.VISIT, EventTarget.SITE));
                    links.visited(visitor);
                    return total;
                })
                .orElseGet(counter::current);
    }

    @Override
    public long currentCount() {
        return counter.current();
    }
}
