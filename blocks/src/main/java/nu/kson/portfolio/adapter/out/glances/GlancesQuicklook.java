package nu.kson.portfolio.adapter.out.glances;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/** Part of GET /api/4/quicklook: CPU and memory usage in percent. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record GlancesQuicklook(double cpu, double mem) {
}
