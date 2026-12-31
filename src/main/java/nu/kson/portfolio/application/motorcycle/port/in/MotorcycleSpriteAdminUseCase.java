package nu.kson.portfolio.application.motorcycle.port.in;

import nu.kson.portfolio.domain.motorcycle.Lamp;
import nu.kson.portfolio.domain.motorcycle.Sprite;
import nu.kson.portfolio.domain.motorcycle.Wheels;
import nu.kson.portfolio.domain.project.Slug;

/** The pixel picture in the garage. Earlier ones are kept, so that rebuilds can be shown later. */
public interface MotorcycleSpriteAdminUseCase {
    /**
     * Makes a new file the current sprite. It must be a PNG of exactly 120x64 pixels, and is saved unchanged.
     * It starts without wheels, since they may be somewhere else than in the one before.
     *
     * @param lamp null when the motorcycle has no headlight to light
     */
    Sprite replaceSprite(Slug slug, byte[] content, Lamp lamp);

    /** @param lamp null removes it */
    void moveLamp(Slug slug, Lamp lamp);

    /** @param wheels null removes them, and then they do not turn */
    void moveWheels(Slug slug, Wheels wheels);

    /** The drawing for the fallback shape is shown again. Not an error when that is already the case. */
    void removeSprite(Slug slug);
}
