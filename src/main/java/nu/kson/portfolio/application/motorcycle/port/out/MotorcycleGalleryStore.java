package nu.kson.portfolio.application.motorcycle.port.out;

import nu.kson.portfolio.domain.motorcycle.MotorcycleImage;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Every method is one transaction, which is finished when the method returns. */
public interface MotorcycleGalleryStore {
    /** Last in the gallery. */
    void add(UUID motorcycleId, MotorcycleImage image, Instant at);

    /** Texts, cover, visibility and order. The order is the one in the list. */
    void update(UUID motorcycleId, List<MotorcycleImage> images);

    /** The address and size of the file. False when the motorcycle has no such image. */
    boolean replaceFile(UUID motorcycleId, MotorcycleImage image);

    /** From the log as well. */
    void delete(UUID motorcycleId, UUID imageId);
}
