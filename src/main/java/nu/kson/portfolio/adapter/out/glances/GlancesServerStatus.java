package nu.kson.portfolio.adapter.out.glances;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/** GET /status, which Glances answers from version 5. */
@JsonIgnoreProperties(ignoreUnknown = true)
record GlancesServerStatus(String glances_version) {
}
