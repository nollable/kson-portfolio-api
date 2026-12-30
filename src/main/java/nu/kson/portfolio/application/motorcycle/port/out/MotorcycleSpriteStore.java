package nu.kson.portfolio.application.motorcycle.port.out;

import nu.kson.portfolio.domain.motorcycle.Lamp;
import nu.kson.portfolio.domain.motorcycle.Sprite;

import java.time.Instant;
import java.util.UUID;

/** Every method is one transaction, which is finished when the method returns. */
public interface MotorcycleSpriteStore {
    /** The one that was current is kept, but no longer current. */
    void addCurrent(UUID id, UUID motorcycleId, Sprite sprite, Instant at);

    /** False when there is no current sprite. */
    boolean updateLamp(UUID motorcycleId, Lamp lamp);

    /** The row is kept, like when it is replaced. */
    void clearCurrent(UUID motorcycleId);
}
