package nu.kson.portfolio.application.motorcycle.port.in;

import nu.kson.portfolio.domain.motorcycle.MotorcycleImage;
import nu.kson.portfolio.domain.project.Slug;

import java.util.List;
import java.util.UUID;

/** The gallery of one motorcycle, hidden ones included. */
public interface MotorcycleImageAdminUseCase {
    /**
     * Adds a photo last in the gallery. Throws {@code DomainValidationException} (field "file") unless it is a WebP
     * without metadata, since the metadata of a photo can tell where it was taken.
     */
    MotorcycleImage addImage(Slug slug, byte[] content);

    /** Saves the whole gallery: every image exactly once, in the order they are shown, and at most one cover. */
    void updateGallery(Slug slug, List<ImageTexts> images);

    /** Also removes it from the log. No other image becomes the cover. */
    void deleteImage(Slug slug, UUID imageId);

    record ImageTexts(UUID id, String alt, String altEn, boolean cover) {
    }
}
