package nu.kson.portfolio.domain.homelab;

import java.util.Objects;

public record SensorReading(String entityId, String label, String value, String unit) {
    
    public SensorReading {
        if (Objects.requireNonNull(entityId, "entityId cannot be null").isBlank()) {
            throw new IllegalArgumentException("entityId cannot be blank");
        }
        if (Objects.requireNonNull(label, "label cannot be null").isBlank()) {
            throw new IllegalArgumentException("label cannot be blank");
        }
        value = value == null ? "unknown" : value;
        unit = unit == null ? "" : unit;
    }
}
