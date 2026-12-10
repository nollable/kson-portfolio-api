package nu.kson.portfolio.application.homelab.port.out;

import nu.kson.portfolio.domain.homelab.SensorReading;

import java.util.List;

public interface SensorReader {
    List<SensorReading> readSensors();

    /** A disabled source is never called and does not affect the status. */
    default boolean enabled() {
        return true;
    }
}
