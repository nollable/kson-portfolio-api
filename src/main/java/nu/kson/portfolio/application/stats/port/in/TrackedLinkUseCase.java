package nu.kson.portfolio.application.stats.port.in;

import nu.kson.portfolio.domain.stats.TrackedLinkStats;

import java.time.LocalDate;
import java.util.List;

public interface TrackedLinkUseCase {

    /** All tracked links with their visits, the latest activity first. */
    List<TrackedLinkStats> list();

    /**
     * Creates the link or replaces its notes.
     *
     * @throws nu.kson.portfolio.domain.DomainValidationException if the code or a note is malformed
     */
    void save(String code, String company, String role, LocalDate sentOn);

    /**
     * Removes the link. Its visits stay in the statistics, without the code. Unknown codes are ignored.
     */
    void delete(String code);
}
