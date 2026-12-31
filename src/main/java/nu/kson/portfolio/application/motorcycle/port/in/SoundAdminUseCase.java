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

    /** Every motorcycle that uses it gets the new sound. The parts that were in the old file are dropped. */
    SoundClip replaceAudio(UUID id, byte[] content, Loop loop);

    /** Gives a part a file of its own, for when it is missing in the file of the engine. */
    SoundClip putPart(UUID id, EnginePart part, byte[] content, double start, double end);

    void deleteSound(UUID id);

    enum EnginePart { REV, LEAVE }

    /**
     * Seconds into the file.
     *
     * @param startEnd null when the start goes straight on into the loop
     */
    record Loop(double start, Double startEnd, double loopStart, double loopEnd) {
    }

    /** @param audioUrl the file of its own that the part already has, or null when it is in the file of the engine */
    record PartDraft(String audioUrl, double start, double end) {
    }

    /** @param rev {@code rev} and {@code leave} are null when the engine does not have them */
    record SoundDraft(String name, SoundCategory category, SoundPlacement placement, Loop loop, double volume,
                      PartDraft rev, PartDraft leave, String credit, String sourceUrl) {
    }
}
