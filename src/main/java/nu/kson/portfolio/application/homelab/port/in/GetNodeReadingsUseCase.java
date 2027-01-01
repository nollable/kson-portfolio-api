package nu.kson.portfolio.application.homelab.port.in;

import nu.kson.portfolio.domain.homelab.NodeReadings;

public interface GetNodeReadingsUseCase {

    /** Every machine, also the hidden ones, from the same read as the summary. Never for a public answer. */
    NodeReadings getNodeReadings();
}
