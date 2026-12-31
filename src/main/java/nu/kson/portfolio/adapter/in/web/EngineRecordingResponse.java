package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.motorcycle.EngineRecording;
import nu.kson.portfolio.domain.motorcycle.EngineRev;

import java.util.UUID;

/** EngineRecording in frontend/src/api/types.ts. */
public record EngineRecordingResponse(UUID id, String name, String audioUrl, double start, double loopStart,
                                      double loopEnd, double volume, Rev rev, String credit, String sourceUrl,
                                      long version) {

    public record Rev(String audioUrl, double start, double end) {
    }

    /** Null means that the motorcycle has the simple sound. */
    static EngineRecordingResponse of(EngineRecording r) {
        return r == null ? null : new EngineRecordingResponse(r.id(), r.name(), r.audioUrl(), r.start(), r.loopStart(),
                r.loopEnd(), r.volume(), toRev(r.rev()), r.credit(), r.sourceUrl(), r.version());
    }

    private static Rev toRev(EngineRev rev) {
        return rev == null ? null : new Rev(rev.audioUrl(), rev.start(), rev.end());
    }
}
