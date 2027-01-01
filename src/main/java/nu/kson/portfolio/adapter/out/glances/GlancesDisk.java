package nu.kson.portfolio.adapter.out.glances;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/** One element of GET /api/4/fs, with the size in bytes too. {@link GlancesFs} is the part that the readings need. */
@JsonIgnoreProperties(ignoreUnknown = true)
record GlancesDisk(String mnt_point, Long size, double percent) {
}
