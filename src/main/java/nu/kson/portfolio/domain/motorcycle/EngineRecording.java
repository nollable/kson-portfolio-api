package nu.kson.portfolio.domain.motorcycle;

import nu.kson.portfolio.domain.DomainValidationException;

import java.util.UUID;

/**
 * A real engine that has been recorded. It is played from {@code start}, and when it reaches {@code loopEnd} it goes back
 * to {@code loopStart}, so that the starter is heard once and the idle until someone turns the engine off. The file is
 * never changed. The times are seconds into it.
 *
 * @param volume    1 is as loud as in the file
 * @param rev       null when there is no sound for opening the throttle
 * @param credit    shown at the motorcycle, for recordings whose license asks for it. May be empty
 * @param sourceUrl where the recording was found. May be empty
 */
public record EngineRecording(
        UUID id,
        String name,
        String audioUrl,
        double start,
        double loopStart,
        double loopEnd,
        double volume,
        EngineRev rev,
        String credit,
        String sourceUrl,
        long version
) {
    static final double MIN_LOOP_SECONDS = 0.5;
    static final double MAX_SECONDS = 600;
    static final double MAX_VOLUME = 2;

    public EngineRecording {
        name = MotorcycleText.required("name", name, 80);
        audioUrl = MotorcycleText.imagePath("audioUrl", audioUrl);
        requireTime("start", start);
        requireTime("loopStart", loopStart);
        requireTime("loopEnd", loopEnd);
        if (loopStart < start) {
            throw new DomainValidationException("loopStart", "The loop must not begin before the start");
        }
        if (loopEnd - loopStart < MIN_LOOP_SECONDS) {
            throw new DomainValidationException("loopEnd", "The loop must be at least " + MIN_LOOP_SECONDS + " seconds");
        }
        // Written so that NaN is refused too.
        if (!(volume >= 0 && volume <= MAX_VOLUME)) {
            throw new DomainValidationException("volume", "Volume must be between 0 and " + MAX_VOLUME);
        }
        credit = MotorcycleText.optional("credit", credit, 200);
        sourceUrl = MotorcycleText.optional("sourceUrl", sourceUrl, 500);
        // It becomes a link on the site.
        if (!sourceUrl.isEmpty() && !sourceUrl.startsWith("https://")) {
            throw new DomainValidationException("sourceUrl", "The source must start with https://");
        }
    }

    static void requireTime(String field, double seconds) {
        if (!(seconds >= 0 && seconds <= MAX_SECONDS)) {
            throw new DomainValidationException(field, field + " must be between 0 and " + MAX_SECONDS + " seconds");
        }
    }
}
