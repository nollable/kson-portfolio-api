package nu.kson.portfolio.adapter.out.glances;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/** One element of GET /api/4/sensors. value can be null in Glances. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record GlancesSensor(String label, Double value, String unit) {
}
