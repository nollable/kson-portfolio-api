package nu.kson.portfolio.application.stats.port.in;

import nu.kson.portfolio.domain.stats.ClientRequest;

public interface RecordClickUseCase {

    /**
     * Counts a click on the target, once per visitor and day. Clicks from bots are ignored.
     *
     * @throws nu.kson.portfolio.domain.DomainValidationException if the target is malformed or not tracked
     */
    void recordClick(String target, ClientRequest request);
}
