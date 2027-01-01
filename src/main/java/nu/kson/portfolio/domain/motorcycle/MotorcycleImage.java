package nu.kson.portfolio.domain.motorcycle;

import nu.kson.portfolio.domain.DomainValidationException;

import java.util.UUID;

/**
 * A photo in the gallery.
 *
 * @param cover      shown at the top of the motorcycle's page, so it cannot be hidden
 * @param visibility where else it is shown
 */
public record MotorcycleImage(UUID id, String imageUrl, int width, int height, String alt, String altEn, boolean cover,
                              ImageVisibility visibility) {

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
        MotorcycleText.notNull("visibility", visibility);
        if (cover && visibility == ImageVisibility.HIDDEN) {
            throw new DomainValidationException("cover", "A hidden image cannot be the cover");
        }
    }

    /** With the visibility of a new photo. */
    public MotorcycleImage(UUID id, String imageUrl, int width, int height, String alt, String altEn, boolean cover) {
        this(id, imageUrl, width, height, alt, altEn, cover, ImageVisibility.NORMAL);
    }

    public boolean isHidden() {
        return visibility == ImageVisibility.HIDDEN;
    }
}
