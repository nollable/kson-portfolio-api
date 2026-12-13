package nu.kson.portfolio.application.stats.port.in;

import nu.kson.portfolio.domain.stats.ClientRequest;
import nu.kson.portfolio.domain.stats.EventType;

public interface RecordEventUseCase {

    /**
     * Counts a click, page view or section view, once per visitor, target and day. Events from bots
     * and from the site owner are ignored.
     *
     * @throws nu.kson.portfolio.domain.DomainValidationException if the type is VISIT, or the target is
     *                                                            malformed or not tracked for the type
     */
    void recordEvent(EventType type, String target, ClientRequest request);
}
