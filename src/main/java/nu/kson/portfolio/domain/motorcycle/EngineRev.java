package nu.kson.portfolio.domain.motorcycle;

import nu.kson.portfolio.domain.DomainValidationException;

/**
 * The sound of opening the throttle once.
 *
 * @param start seconds into the file
 * @param end   seconds into the file
 */
public record EngineRev(String audioUrl, double start, double end) {

    static final double MIN_SECONDS = 0.2;

    public EngineRev {
        audioUrl = MotorcycleText.imagePath("audioUrl", audioUrl);
        EngineRecording.requireTime("revStart", start);
        EngineRecording.requireTime("revEnd", end);
        if (end - start < MIN_SECONDS) {
            throw new DomainValidationException("revEnd", "The throttle must be at least " + MIN_SECONDS + " seconds");
        }
    }
}
