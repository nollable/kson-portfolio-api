package nu.kson.portfolio.domain.motorcycle;

import nu.kson.portfolio.domain.DomainValidationException;

import java.util.UUID;

/**
 * A sound in the library. It is played from {@code start}, and when it reaches {@code loopEnd} it goes back
 * to {@code loopStart}, so that the starter of an engine is heard once and the idle until someone turns it off. An
 * effect has no loop, and ends at {@code loopEnd}. The file is never changed. The times are seconds into it.
 *
 * @param placement null when it is only saved. Dropped when the category cannot be there
 * @param volume    1 is as loud as in the file
 * @param rev       for engines, or null when there is no sound for opening the throttle
 * @param credit    shown in the garage, for recordings whose license asks for it. May be empty
 * @param sourceUrl where the recording was found. May be empty
 */
public record SoundClip(
        UUID id,
        String name,
        SoundCategory category,
        SoundPlacement placement,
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
    static final double MAX_SECONDS = 600;
    static final double MAX_VOLUME = 2;

    public SoundClip {
        name = MotorcycleText.required("name", name, 80);
        audioUrl = MotorcycleText.imagePath("audioUrl", audioUrl);
        MotorcycleText.notNull("category", category);
        placement = category.canBeAt(placement) ? placement : null;
        requireTime("start", start);
        loopStart = category == SoundCategory.EFFECT ? start : loopStart;
        requireTime("loopStart", loopStart);
        requireTime("loopEnd", loopEnd);
        if (loopStart < start) {
            throw new DomainValidationException("loopStart", "The loop must not begin before the start");
        }
        if (loopEnd - loopStart < category.minSeconds()) {
            throw new DomainValidationException("loopEnd", "It must be at least " + category.minSeconds() + " seconds");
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
