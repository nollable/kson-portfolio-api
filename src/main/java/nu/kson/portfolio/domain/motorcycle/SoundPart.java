package nu.kson.portfolio.domain.motorcycle;

import nu.kson.portfolio.domain.DomainValidationException;

/**
 * A part of an engine that is heard once when something happens, such as opening the throttle.
 *
 * @param audioUrl the same file as the rest of the engine, or one of its own
 * @param start    seconds into the file
 * @param end      seconds into the file
 */
public record SoundPart(String audioUrl, double start, double end) {

    static final double MIN_SECONDS = 0.2;

    public SoundPart {
        audioUrl = MotorcycleText.imagePath("audioUrl", audioUrl);
        SoundClip.requireTime("partStart", start);
        SoundClip.requireTime("partEnd", end);
        if (end - start < MIN_SECONDS) {
            throw new DomainValidationException("partEnd", "A part must be at least " + MIN_SECONDS + " seconds");
        }
    }
}
