package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.motorcycle.SoundClip;
import nu.kson.portfolio.domain.motorcycle.SoundPart;

import java.util.UUID;

/** SoundClip in frontend/src/api/types.ts. */
public record SoundClipResponse(UUID id, String name, String category, String placement, String audioUrl, double start, Double startEnd, double loopStart,
                                      double loopEnd, double volume, Part rev, Part leave, String credit, String sourceUrl,
                                      long version) {

    public record Part(String audioUrl, double start, double end) {
    }

    /** Null means that the motorcycle has the simple sound. */
    static SoundClipResponse of(SoundClip r) {
        return r == null ? null : new SoundClipResponse(r.id(), r.name(), r.category().name(),
                r.placement() == null ? null : r.placement().name(), r.audioUrl(), r.start(), r.startEnd(), r.loopStart(),
                r.loopEnd(), r.volume(), toPart(r.rev()), toPart(r.leave()), r.credit(), r.sourceUrl(), r.version());
    }

    private static Part toPart(SoundPart part) {
        return part == null ? null : new Part(part.audioUrl(), part.start(), part.end());
    }
}
