package nu.kson.portfolio.adapter.out.glances;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/** One element of GET /api/4/fs. Snake_case names match the JSON on purpose. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record GlancesFs(String mnt_point, double percent) {
}
