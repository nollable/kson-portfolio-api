package nu.kson.portfolio.adapter.out.glances;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/** Part of GET /api/4/load: load average over the last minute. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record GlancesLoad(double min1) {
}
