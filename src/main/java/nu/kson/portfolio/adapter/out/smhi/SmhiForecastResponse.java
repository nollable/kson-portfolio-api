package nu.kson.portfolio.adapter.out.smhi;

import java.time.Instant;
import java.util.List;

/** The parts of a snow1g point forecast that are used. The names are SMHI's own. */
record SmhiForecastResponse(Instant createdTime, List<Step> timeSeries) {

    record Step(Instant time, Data data) {
    }

    record Data(Double air_temperature, Integer symbol_code) {
    }
}
