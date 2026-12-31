package nu.kson.portfolio.application.motorcycle.port.in;

import nu.kson.portfolio.domain.motorcycle.EngineRecording;

import java.util.List;
import java.util.UUID;

/** The library of real engine sounds. A motorcycle chooses one of them in its own form. */
public interface EngineRecordingAdminUseCase {

    List<EngineRecording> listRecordings();

    EngineRecording addRecording(String name, byte[] content, Loop loop, double volume);

    /** Everything but the files. */
    EngineRecording updateRecording(UUID id, RecordingDraft draft, long expectedVersion);

    /** Every motorcycle that uses it gets the new sound. */
    EngineRecording replaceAudio(UUID id, byte[] content, Loop loop);

    /** Adds the sound of opening the throttle, or replaces the one that is there. */
    EngineRecording putRev(UUID id, byte[] content, double start, double end);

    EngineRecording removeRev(UUID id);

    void deleteRecording(UUID id);

    /** Seconds into the file. */
    record Loop(double start, double loopStart, double loopEnd) {
    }

    /** @param revStart {@code revStart} and {@code revEnd} are ignored when the recording has no rev */
    record RecordingDraft(String name, Loop loop, double volume, Double revStart, Double revEnd, String credit,
                          String sourceUrl) {
    }
}
