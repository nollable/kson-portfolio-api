package nu.kson.portfolio.adapter.out.glances;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/** One element of GET /api/4/containers. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record GlancesContainer(String name, String status) {
}
