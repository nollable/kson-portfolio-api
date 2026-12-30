package nu.kson.portfolio.domain.motorcycle;

import java.util.List;

/**
 * Everything on a motorcycle's own page.
 *
 * @param images in gallery order
 * @param log    newest first
 */
public record MotorcycleProfile(GarageMotorcycle garage, List<MotorcycleImage> images, List<LogEntry> log) {

    public MotorcycleProfile {
        images = List.copyOf(images);
        log = List.copyOf(log);
    }

    public Motorcycle motorcycle() {
        return garage.motorcycle();
    }
}
