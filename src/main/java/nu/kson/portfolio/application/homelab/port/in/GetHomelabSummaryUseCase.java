package nu.kson.portfolio.application.homelab.port.in;

import nu.kson.portfolio.domain.homelab.HomelabSummary;

public interface GetHomelabSummaryUseCase {
    /** What visitors may see. Hidden machines are left out, and do not affect the status. */
    HomelabSummary getSummary();
}
