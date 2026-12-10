package nu.kson.portfolio.adapter.out.glances;

import nu.kson.portfolio.application.homelab.port.out.NodeStatusReader;
import nu.kson.portfolio.application.homelab.port.out.SourceUnavailableException;
import nu.kson.portfolio.domain.homelab.NodeMetrics;
import nu.kson.portfolio.domain.homelab.NodeStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.Clock;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

/**
 * Reads every configured node from its Glances API v4, all nodes in parallel.
 * A node that does not answer is returned offline. It never throws for a node that is down.
 */
@Component
public class GlancesNodeReader implements NodeStatusReader {

    private static final Logger log = LoggerFactory.getLogger(GlancesNodeReader.class);

    private final GlancesProperties properties;
    private final Clock clock;
    private final Map<String, RestClient> clients = new LinkedHashMap<>();

    public GlancesNodeReader(GlancesProperties properties, Clock clock) {
        this.properties = properties;
        this.clock = clock;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(properties.timeout());
        factory.setReadTimeout(properties.timeout());
        for (GlancesProperties.Node node : properties.nodes()) {
            clients.put(node.id(), RestClient.builder()
                    .baseUrl(String.valueOf(node.baseUrl()))
                    .requestFactory(factory)
                    .build());
        }
    }

    @Override
    public boolean enabled() {
        // TODO(loop): true when properties.nodes() is not empty
        throw new UnsupportedOperationException("TODO(loop)");
    }

    @Override
    public List<NodeStatus> readNodes() {
        // TODO(loop):
        //   try (ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor()) {
        //       submit readNode(node) for every node in properties.nodes(), keep the futures in config order,
        //       then return the results of future.get() in the same order
        //   }
        //   catch InterruptedException: Thread.currentThread().interrupt();
        //       throw new SourceUnavailableException("Interrupted while reading Glances", e)
        //   catch ExecutionException: throw new IllegalStateException("Unexpected error while reading Glances", e.getCause())
        throw new UnsupportedOperationException("TODO(loop)");
    }

    private NodeStatus readNode(GlancesProperties.Node node) {
        // TODO(loop): RestClient client = clients.get(node.id()); then inside try:
        //   quicklook = client.get().uri("/api/4/quicklook").retrieve().body(GlancesQuicklook.class)
        //   load      = ... "/api/4/load"   -> GlancesLoad.class
        //   fs        = ... "/api/4/fs"     -> GlancesFs[].class
        //   uptime    = ... "/api/4/uptime" -> String.class
        //   if quicklook, load or fs is null: return NodeStatus.offline(node.id(), node.displayName(), node.role())
        //   sensors    = readOptional(client, "/api/4/sensors", GlancesSensor[].class)
        //   containers = readOptional(client, "/api/4/containers", GlancesContainer[].class)
        //   metrics = GlancesMapper.toMetrics(node, quicklook, load, fs, uptime, sensors, containers)
        //   return NodeStatus.online(node.id(), node.displayName(), node.role(), metrics, clock.instant())
        // catch (RestClientException | IllegalArgumentException e):
        //   log.debug("Glances node {} unavailable: {}", node.id(), e.getMessage());
        //   return NodeStatus.offline(node.id(), node.displayName(), node.role())
        throw new UnsupportedOperationException("TODO(loop)");
    }

    /** sensors and containers are optional: a 404 or any other error gives null, the node stays online. */
    private static <T> T readOptional(RestClient client, String path, Class<T> type) {
        // TODO(loop): return client.get().uri(path).retrieve().body(type); on RestClientException return null
        throw new UnsupportedOperationException("TODO(loop)");
    }
}
