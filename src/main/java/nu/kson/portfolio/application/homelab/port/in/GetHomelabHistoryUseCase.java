package nu.kson.portfolio.application.homelab.port.in;

import nu.kson.portfolio.domain.homelab.NodeHistory;

import java.util.List;

public interface GetHomelabHistoryUseCase {
    /** The last 24 hours of the machines visitors may see. Hidden machines are never here. */
    List<NodeHistory> history();
}
