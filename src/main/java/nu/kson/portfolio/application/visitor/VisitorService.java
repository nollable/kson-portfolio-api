package nu.kson.portfolio.application.visitor;

import nu.kson.portfolio.application.stats.LinkOpenListener;
import nu.kson.portfolio.application.stats.VisitorIdentifier;
import nu.kson.portfolio.application.visitor.port.in.VisitorCountUseCase;
import nu.kson.portfolio.application.visitor.port.out.VisitorCounter;
import nu.kson.portfolio.domain.stats.ClientRequest;
import nu.kson.portfolio.domain.stats.EventTarget;
import nu.kson.portfolio.domain.stats.EventType;
import nu.kson.portfolio.domain.stats.StatsEvent;

/**
 * Thin on purpose: the dedup and the counting are one atomic SQL statement in the persistence
 * adapter. The visit is counted once per visitor (IP) and day. A tracked link is stored as its own LINK_OPEN
 * event every time it is opened, so it gets its own time even when the IP already visited that day.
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
                    StatsEvent open = visitor.linkOpen();
                    if (open != null) {
                        counter.recordLinkOpen(open);
                    }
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
