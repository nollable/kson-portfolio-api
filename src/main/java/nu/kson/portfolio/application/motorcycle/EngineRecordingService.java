package nu.kson.portfolio.application.motorcycle;

import nu.kson.portfolio.application.motorcycle.port.in.EngineRecordingAdminUseCase;
import nu.kson.portfolio.application.motorcycle.port.out.EngineRecordingStore;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.motorcycle.AudioFormat;
import nu.kson.portfolio.domain.motorcycle.EngineRecording;
import nu.kson.portfolio.domain.motorcycle.EngineRev;

import java.lang.System.Logger.Level;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import java.util.function.Function;
import java.util.function.Supplier;

public class EngineRecordingService implements EngineRecordingAdminUseCase {

    private static final System.Logger LOG = System.getLogger(EngineRecordingService.class.getName());

    private final EngineRecordingStore recordings;
    private final MotorcycleFiles files;
    private final Clock clock;
    private final Supplier<UUID> idGenerator;

    public EngineRecordingService(EngineRecordingStore recordings, MotorcycleFiles files, Clock clock,
                                  Supplier<UUID> idGenerator) {
        this.recordings = recordings;
        this.files = files;
        this.clock = clock;
        this.idGenerator = idGenerator;
    }

    @Override
    public List<EngineRecording> listRecordings() {
        return recordings.findAll();
    }

    @Override
    public EngineRecording addRecording(String name, byte[] content, Loop loop, double volume) {
        UUID id = idGenerator.get();
        files.save(content, extension(content), url -> recordings.add(new EngineRecording(id, name, url, loop.start(),
                loop.loopStart(), loop.loopEnd(), volume, null, "", "", 0), clock.instant()));
        return get(id);
    }

    @Override
    public EngineRecording updateRecording(UUID id, RecordingDraft draft, long expectedVersion) {
        EngineRecording r = get(id);
        EngineRev rev = r.rev() == null ? null
                : new EngineRev(r.rev().audioUrl(), required("revStart", draft.revStart()), required("revEnd", draft.revEnd()));
        return update(new EngineRecording(id, draft.name(), r.audioUrl(), draft.loop().start(), draft.loop().loopStart(),
                draft.loop().loopEnd(), draft.volume(), rev, draft.credit(), draft.sourceUrl(), expectedVersion));
    }

    @Override
    public EngineRecording replaceAudio(UUID id, byte[] content, Loop loop) {
        EngineRecording r = get(id);
        saveFile(content, url -> new EngineRecording(id, r.name(), url, loop.start(), loop.loopStart(), loop.loopEnd(),
                r.volume(), r.rev(), r.credit(), r.sourceUrl(), r.version()));
        deleteFile(r.audioUrl());
        return get(id);
    }

    @Override
    public EngineRecording putRev(UUID id, byte[] content, double start, double end) {
        EngineRecording r = get(id);
        saveFile(content, url -> withRev(r, new EngineRev(url, start, end)));
        deleteRevFile(r);
        return get(id);
    }

    @Override
    public EngineRecording removeRev(UUID id) {
        EngineRecording r = get(id);
        if (r.rev() == null) {
            return r;
        }
        EngineRecording updated = update(withRev(r, null));
        deleteRevFile(r);
        return updated;
    }

    /** The row goes first: a file without a row is never heard, a row without its file is silent. */
    @Override
    public void deleteRecording(UUID id) {
        EngineRecording r = get(id);
        recordings.delete(id);
        deleteFile(r.audioUrl());
        deleteRevFile(r);
    }

    private void saveFile(byte[] content, Function<String, EngineRecording> change) {
        files.save(content, extension(content), url -> update(change.apply(url)));
    }

    private EngineRecording update(EngineRecording recording) {
        if (!recordings.update(recording, clock.instant())) {
            throw new EngineRecordingVersionConflictException(recording.id(), recording.version());
        }
        return get(recording.id());
    }

    private EngineRecording get(UUID id) {
        return recordings.findById(id).orElseThrow(() -> MotorcyclePartNotFoundException.recording(id));
    }

    private void deleteRevFile(EngineRecording recording) {
        if (recording.rev() != null) {
            deleteFile(recording.rev().audioUrl());
        }
    }

    /** The change is already saved, so an old file that cannot be removed is no reason to answer with an error. */
    private void deleteFile(String url) {
        try {
            files.delete(url);
        } catch (RuntimeException e) {
            LOG.log(Level.WARNING, "Could not delete the engine sound " + url, e);
        }
    }

    private String extension(byte[] content) {
        files.requireValidSize(content);
        return AudioFormat.detect(content)
                .orElseThrow(() -> new DomainValidationException("file", "The sound must be an MP3, WAV or OGG file"))
                .extension();
    }

    private static EngineRecording withRev(EngineRecording r, EngineRev rev) {
        return new EngineRecording(r.id(), r.name(), r.audioUrl(), r.start(), r.loopStart(), r.loopEnd(), r.volume(), rev,
                r.credit(), r.sourceUrl(), r.version());
    }

    private static double required(String field, Double value) {
        if (value == null) {
            throw new DomainValidationException(field, field + " is required");
        }
        return value;
    }
}
