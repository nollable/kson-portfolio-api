package nu.kson.portfolio.adapter.out.glances;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.net.URI;
import java.time.Duration;
import java.util.List;

/**
 * @param timeout for connecting to a machine, and for each of its answers
 * @param nodes   the machines to start with, in display order. They are moved to the database once, and not read after that
 */
@ConfigurationProperties("homelab.glances")
public record GlancesProperties(Duration timeout, List<Node> nodes) {

    public GlancesProperties {
        timeout = timeout == null ? Duration.ofSeconds(2) : timeout;
        nodes = nodes == null ? List.of() : List.copyOf(nodes);
    }

    /**
     * @param diskMountPoint  the {@code mnt_point} in /api/4/fs whose percent is the node's disk usage
     * @param tempSensorLabel the {@code label} in /api/4/sensors that is the CPU temperature
     */
    public record Node(String id, String displayName, String role, URI baseUrl,
                       String diskMountPoint, String tempSensorLabel) {
    }
}
