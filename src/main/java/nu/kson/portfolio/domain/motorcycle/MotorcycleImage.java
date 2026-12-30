package nu.kson.portfolio.domain.motorcycle;

import nu.kson.portfolio.domain.DomainValidationException;

import java.util.UUID;

/**
 * A photo in the gallery.
 *
 * @param cover shown at the top of the motorcycle's page
 */
public record MotorcycleImage(UUID id, String imageUrl, int width, int height, String alt, String altEn, boolean cover) {

    public MotorcycleImage {
        MotorcycleText.notNull("id", id);
        imageUrl = MotorcycleText.imagePath("imageUrl", imageUrl);
        if (width <= 0) {
            throw new DomainValidationException("width", "width must be positive");
        }
        if (height <= 0) {
            throw new DomainValidationException("height", "height must be positive");
        }
        alt = MotorcycleText.optional("alt", alt, 200);
        altEn = MotorcycleText.optional("altEn", altEn, 200);
    }
}
