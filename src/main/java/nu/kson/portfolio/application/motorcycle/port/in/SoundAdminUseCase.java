package nu.kson.portfolio.application.motorcycle.port.in;

import nu.kson.portfolio.domain.motorcycle.SoundCategory;
import nu.kson.portfolio.domain.motorcycle.SoundClip;
import nu.kson.portfolio.domain.motorcycle.SoundPlacement;

import java.util.List;
import java.util.UUID;

/** The sound library. A motorcycle chooses its engine in its own form, the others are placed in the garage from here. */
public interface SoundAdminUseCase {

    List<SoundClip> listSounds();

    SoundClip addSound(SoundDraft draft, byte[] content);

    /** Everything but the files. */
    SoundClip updateSound(UUID id, SoundDraft draft, long expectedVersion);

    /** Every motorcycle that uses it gets the new sound. */
    SoundClip replaceAudio(UUID id, byte[] content, Loop loop);

    /** Adds the sound of opening the throttle, or replaces the one that is there. */
    SoundClip putRev(UUID id, byte[] content, double start, double end);

    SoundClip removeRev(UUID id);

    void deleteSound(UUID id);

    /** Seconds into the file. */
    record Loop(double start, double loopStart, double loopEnd) {
    }

    /** @param revStart {@code revStart} and {@code revEnd} are ignored when the recording has no rev */
    record SoundDraft(String name, SoundCategory category, SoundPlacement placement, Loop loop, double volume,
                      Double revStart, Double revEnd, String credit, String sourceUrl) {
    }
}
