package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.motorcycle.SoundClip;
import nu.kson.portfolio.domain.motorcycle.EngineRev;

import java.util.UUID;

/** SoundClip in frontend/src/api/types.ts. */
public record SoundClipResponse(UUID id, String name, String category, String placement, String audioUrl, double start, double loopStart,
                                      double loopEnd, double volume, Rev rev, String credit, String sourceUrl,
                                      long version) {

    public record Rev(String audioUrl, double start, double end) {
    }

    /** Null means that the motorcycle has the simple sound. */
    static SoundClipResponse of(SoundClip r) {
        return r == null ? null : new SoundClipResponse(r.id(), r.name(), r.category().name(),
                r.placement() == null ? null : r.placement().name(), r.audioUrl(), r.start(), r.loopStart(),
                r.loopEnd(), r.volume(), toRev(r.rev()), r.credit(), r.sourceUrl(), r.version());
    }

    private static Rev toRev(EngineRev rev) {
        return rev == null ? null : new Rev(rev.audioUrl(), rev.start(), rev.end());
    }
}
