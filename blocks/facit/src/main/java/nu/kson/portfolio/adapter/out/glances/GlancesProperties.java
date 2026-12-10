package nu.kson.portfolio.adapter.out.glances;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.net.URI;
import java.time.Duration;
import java.util.List;

/**
 * @param timeout connect and read timeout for every Glances request
 * @param nodes   the nodes to read, in display order. No nodes means the Glances source is disabled.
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
