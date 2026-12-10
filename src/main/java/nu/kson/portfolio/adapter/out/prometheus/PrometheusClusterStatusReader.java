package nu.kson.portfolio.adapter.out.prometheus;

import nu.kson.portfolio.application.homelab.port.out.ClusterStatusReader;
import nu.kson.portfolio.application.homelab.port.out.SourceUnavailableException;
import nu.kson.portfolio.domain.homelab.ClusterStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.List;

@Component
public class PrometheusClusterStatusReader implements ClusterStatusReader {

    private final PrometheusProperties properties;
    private final RestClient restClient;

    public PrometheusClusterStatusReader(PrometheusProperties properties) {
        this.properties = properties;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(properties.timeout());
        factory.setReadTimeout(properties.timeout());
        this.restClient = RestClient.builder()
                .baseUrl(String.valueOf(properties.baseUrl()))
                .requestFactory(factory)
                .build();
    }

    /** Disabled when base-url is missing or blank. */
    @Override
    public boolean enabled() {
        return properties.baseUrl() != null && !properties.baseUrl().toString().isBlank();
    }

    @Override
    public ClusterStatus readClusterStatus() {
        PrometheusProperties.Queries queries = properties.queries();
        int nodesReady = Math.max(0, (int) Math.round(query(queries.nodesReady())));
        int nodesTotal = Math.max(0, (int) Math.round(query(queries.nodesTotal())));
        int podsRunning = Math.max(0, (int) Math.round(query(queries.podsRunning())));
        double cpuUsagePercent = Math.max(0, Math.min(100, query(queries.cpuUsagePercent())));
        return new ClusterStatus(Math.min(nodesReady, nodesTotal), nodesTotal, podsRunning, cpuUsagePercent);
    }

    private double query(String promQl) {
        PrometheusQueryResponse response;
        try {
            // Template variable so that braces, quotes and = in PromQL are encoded correctly.
            response = restClient.get()
                    .uri("/api/v1/query?query={q}", promQl)
                    .retrieve()
                    .body(PrometheusQueryResponse.class);
        } catch (RestClientException e) {
            throw new SourceUnavailableException("Failed to query Prometheus: " + promQl, e);
        }
        if (response == null || !"success".equals(response.status())) {
            throw new SourceUnavailableException("Prometheus query did not succeed: " + promQl, null);
        }
        if (response.data() == null || response.data().result() == null || response.data().result().isEmpty()) {
            return 0;
        }
        List<Object> value = response.data().result().get(0).value();
        double parsed;
        try {
            parsed = Double.parseDouble(String.valueOf(value.get(1)));
        } catch (RuntimeException e) {
            throw new SourceUnavailableException("Invalid Prometheus value for: " + promQl, e);
        }
        // Prometheus can answer "NaN" or "+Inf", which parseDouble accepts and Math.min/max let through.
        if (!Double.isFinite(parsed)) {
            throw new SourceUnavailableException("Invalid Prometheus value for: " + promQl, null);
        }
        return parsed;
    }
}
