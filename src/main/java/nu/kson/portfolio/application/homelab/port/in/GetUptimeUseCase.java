package nu.kson.portfolio.application.homelab.port.in;

import nu.kson.portfolio.domain.homelab.NodeUptime;

import java.util.List;

public interface GetUptimeUseCase {
    /** Every machine with one entry per day for the last {@code days} days, today included, oldest first. */
    List<NodeUptime> uptime(int days);
}
