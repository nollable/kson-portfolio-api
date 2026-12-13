package nu.kson.portfolio.application.stats;

import nu.kson.portfolio.application.stats.port.in.TrackedLinkUseCase;
import nu.kson.portfolio.application.stats.port.out.LinkOpenedNotifier;
import nu.kson.portfolio.application.stats.port.out.TrackedLinkStore;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.stats.Campaign;
import nu.kson.portfolio.domain.stats.TrackedLink;
import nu.kson.portfolio.domain.stats.TrackedLinkStats;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.concurrent.Executor;

/**
 * The owner's tracked links. A visit on a link sends a notice the first time the link is opened each day.
 * The notice is sent on the executor, so a slow Home Assistant never slows the visit down.
 */
public class TrackedLinkService implements TrackedLinkUseCase, LinkOpenListener {

    private final TrackedLinkStore store;
    private final LinkOpenedNotifier notifier;
    private final Executor executor;
    private final Clock clock;

    public TrackedLinkService(TrackedLinkStore store, LinkOpenedNotifier notifier, Executor executor, Clock clock) {
        this.store = store;
        this.notifier = notifier;
        this.executor = executor;
        this.clock = clock;
    }

    @Override
    public List<TrackedLinkStats> list() {
        return store.listWithStats();
    }

    @Override
    public void save(String code, String company, String role, LocalDate sentOn) {
        if (company == null || company.isBlank()) {
            throw new DomainValidationException("company", "Company must not be blank");
        }
        store.save(new TrackedLink(code, company, role, sentOn, clock.instant()));
    }

    @Override
    public void delete(String code) {
        String valid = Campaign.of(code);
        if (valid != null) {
            store.delete(valid);
        }
    }

    @Override
    public void visited(IdentifiedVisitor visitor) {
        if (visitor.campaign() == null) {
            return;
        }
        store.markOpened(visitor.campaign(), visitor.day(), visitor.at())
                .ifPresent(link -> executor.execute(() -> notifier.linkOpened(link, visitor.location())));
    }
}
