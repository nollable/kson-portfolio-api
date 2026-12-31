package nu.kson.portfolio.application.motorcycle;

import nu.kson.portfolio.domain.project.Slug;

public class MotorcycleNotFoundException extends RuntimeException {
    public MotorcycleNotFoundException(Slug slug) {
        super("Motorcycle not found: " + slug.value());
    }
}
