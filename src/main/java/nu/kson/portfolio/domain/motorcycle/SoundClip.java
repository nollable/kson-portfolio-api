package nu.kson.portfolio.domain.motorcycle;

import nu.kson.portfolio.domain.DomainValidationException;

import java.util.UUID;

/**
 * A sound in the library. It is played from {@code start}, and when it reaches {@code loopEnd} it goes back
 * to {@code loopStart}. An effect has no loop, and ends at {@code loopEnd}. An engine has up to four parts, which can be
 * anywhere in the file: the start is heard once, the idle is the loop, and the rev and leave are heard when asked for. The file is never changed. The times are seconds into it.
 *
 * @param placement null when it is only saved. Dropped when the category cannot be there
 * @param startEnd  for engines, where the start ends. Null when it goes straight on into the loop
 * @param volume    1 is as loud as in the file
 * @param rev       for engines, opening the throttle. May be null
 * @param leave     for engines, riding away. May be null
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
        Double startEnd,
        double loopStart,
        double loopEnd,
        double volume,
        SoundPart rev,
        SoundPart leave,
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
        if (category != SoundCategory.ENGINE) {
            startEnd = null;
            rev = null;
            leave = null;
        }
        requireTime("start", start);
        loopStart = category == SoundCategory.EFFECT ? start : loopStart;
        requireTime("loopStart", loopStart);
        requireTime("loopEnd", loopEnd);
        if (startEnd != null) {
            requireTime("startEnd", startEnd);
            if (startEnd - start < SoundPart.MIN_SECONDS) {
                throw new DomainValidationException("startEnd", "The start must be at least " + SoundPart.MIN_SECONDS + " seconds");
            }
        } else if (loopStart < start) {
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
