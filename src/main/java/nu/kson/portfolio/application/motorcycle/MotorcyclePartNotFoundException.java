package nu.kson.portfolio.application.motorcycle;

import nu.kson.portfolio.domain.project.Slug;

import java.util.UUID;

/** The motorcycle exists, but not the image, log entry or sprite. Also for an engine recording that does not exist. */
public class MotorcyclePartNotFoundException extends RuntimeException {

    private MotorcyclePartNotFoundException(String message) {
        super(message);
    }

    static MotorcyclePartNotFoundException image(Slug slug, UUID id) {
        return new MotorcyclePartNotFoundException("Image not found for " + slug.value() + ": " + id);
    }

    static MotorcyclePartNotFoundException logEntry(Slug slug, UUID id) {
        return new MotorcyclePartNotFoundException("Log entry not found for " + slug.value() + ": " + id);
    }

    static MotorcyclePartNotFoundException recording(UUID id) {
        return new MotorcyclePartNotFoundException("Engine recording not found: " + id);
    }

    static MotorcyclePartNotFoundException sprite(Slug slug) {
        return new MotorcyclePartNotFoundException("No sprite for " + slug.value());
    }
}
