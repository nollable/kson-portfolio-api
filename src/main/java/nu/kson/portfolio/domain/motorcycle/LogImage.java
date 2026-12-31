package nu.kson.portfolio.domain.motorcycle;

/** A photo from the motorcycle's gallery, used in a log entry. */
public record LogImage(MotorcycleImage image, LogImageRole role) {

    public LogImage {
        MotorcycleText.notNull("image", image);
        MotorcycleText.notNull("role", role);
    }
}
