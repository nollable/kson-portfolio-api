package nu.kson.portfolio.application.stats.port.out;

import nu.kson.portfolio.domain.stats.TrackedLink;
import nu.kson.portfolio.domain.stats.TrackedLinkStats;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TrackedLinkStore {

    List<TrackedLinkStats> listWithStats();

    /** Inserts the link, or replaces company, role and sentOn of an existing one. createdAt is kept. */
    void save(TrackedLink link);

    /** Deletes the link and takes the code off its visits, in one transaction. */
    void delete(String code);

    /**
     * Notes that the link was opened on day, creating the link if it does not exist.
     *
     * @return the link if this is the first time it was opened that day, empty otherwise
     */
    Optional<TrackedLink> markOpened(String code, LocalDate day, Instant at);
}
