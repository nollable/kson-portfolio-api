package nu.kson.portfolio.support;

import nu.kson.portfolio.application.homelab.port.out.SensorReader;
import nu.kson.portfolio.domain.homelab.SensorReading;

import java.util.List;

/** Returns {@link #readings}, or throws {@link #failure} if it is set. Counts the calls. */
public final class FakeSensorReader implements SensorReader {
    public volatile int calls;
    public volatile RuntimeException failure;
    public volatile List<SensorReading> readings =
            List.of(new SensorReading("sensor.office_temperature", "Kontor", "21.5", "C"));

    @Override
    public List<SensorReading> readSensors() {
        calls++;
        if (failure != null) {
            throw failure;
        }
        return readings;
    }
}
