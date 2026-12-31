package nu.kson.portfolio.application.motorcycle;

import nu.kson.portfolio.application.motorcycle.port.in.SoundAdminUseCase;
import nu.kson.portfolio.application.motorcycle.port.in.SoundQueryUseCase;
import nu.kson.portfolio.application.motorcycle.port.out.SoundStore;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.motorcycle.AudioFormat;
import nu.kson.portfolio.domain.motorcycle.SoundClip;
import nu.kson.portfolio.domain.motorcycle.EngineRev;

import java.lang.System.Logger.Level;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import java.util.function.Function;
import java.util.function.Supplier;

public class SoundService implements SoundAdminUseCase, SoundQueryUseCase {

    private static final System.Logger LOG = System.getLogger(SoundService.class.getName());

    private final SoundStore sounds;
    private final MotorcycleFiles files;
    private final Clock clock;
    private final Supplier<UUID> idGenerator;

    public SoundService(SoundStore sounds, MotorcycleFiles files, Clock clock,
                                  Supplier<UUID> idGenerator) {
        this.sounds = sounds;
        this.files = files;
        this.clock = clock;
        this.idGenerator = idGenerator;
    }

    @Override
    public List<SoundClip> listSounds() {
        return sounds.findAll();
    }

    @Override
    public List<SoundClip> listGarageSounds() {
        return sounds.findAll().stream().filter(clip -> clip.placement() != null).toList();
    }

    @Override
    public SoundClip addSound(SoundDraft draft, byte[] content) {
        UUID id = idGenerator.get();
        files.save(content, extension(content), url -> sounds.add(clip(id, draft, url, null, 0), clock.instant()));
        return get(id);
    }

    @Override
    public SoundClip updateSound(UUID id, SoundDraft draft, long expectedVersion) {
        SoundClip r = get(id);
        EngineRev rev = r.rev() == null ? null
                : new EngineRev(r.rev().audioUrl(), required("revStart", draft.revStart()), required("revEnd", draft.revEnd()));
        return update(clip(id, draft, r.audioUrl(), rev, expectedVersion));
    }

    @Override
    public SoundClip replaceAudio(UUID id, byte[] content, Loop loop) {
        SoundClip r = get(id);
        saveFile(content, url -> new SoundClip(id, r.name(), r.category(), r.placement(), url, loop.start(), loop.loopStart(), loop.loopEnd(),
                r.volume(), r.rev(), r.credit(), r.sourceUrl(), r.version()));
        deleteFile(r.audioUrl());
        return get(id);
    }

    @Override
    public SoundClip putRev(UUID id, byte[] content, double start, double end) {
        SoundClip r = get(id);
        saveFile(content, url -> withRev(r, new EngineRev(url, start, end)));
        deleteRevFile(r);
        return get(id);
    }

    @Override
    public SoundClip removeRev(UUID id) {
        SoundClip r = get(id);
        if (r.rev() == null) {
            return r;
        }
        SoundClip updated = update(withRev(r, null));
        deleteRevFile(r);
        return updated;
    }

    /** The row goes first: a file without a row is never heard, a row without its file is silent. */
    @Override
    public void deleteSound(UUID id) {
        SoundClip r = get(id);
        sounds.delete(id);
        deleteFile(r.audioUrl());
        deleteRevFile(r);
    }

    private void saveFile(byte[] content, Function<String, SoundClip> change) {
        files.save(content, extension(content), url -> update(change.apply(url)));
    }

    private SoundClip update(SoundClip recording) {
        if (!sounds.update(recording, clock.instant())) {
            throw new SoundVersionConflictException(recording.id(), recording.version());
        }
        return get(recording.id());
    }

    private SoundClip get(UUID id) {
        return sounds.findById(id).orElseThrow(() -> MotorcyclePartNotFoundException.recording(id));
    }

    private void deleteRevFile(SoundClip recording) {
        if (recording.rev() != null) {
            deleteFile(recording.rev().audioUrl());
        }
    }

    /** The change is already saved, so an old file that cannot be removed is no reason to answer with an error. */
    private void deleteFile(String url) {
        try {
            files.delete(url);
        } catch (RuntimeException e) {
            LOG.log(Level.WARNING, "Could not delete the sound " + url, e);
        }
    }

    private String extension(byte[] content) {
        files.requireValidSize(content);
        return AudioFormat.detect(content)
                .orElseThrow(() -> new DomainValidationException("file", "The sound must be an MP3, WAV or OGG file"))
                .extension();
    }

    private static SoundClip clip(UUID id, SoundDraft d, String audioUrl, EngineRev rev, long version) {
        return new SoundClip(id, d.name(), d.category(), d.placement(), audioUrl, d.loop().start(), d.loop().loopStart(),
                d.loop().loopEnd(), d.volume(), rev, d.credit(), d.sourceUrl(), version);
    }

    private static SoundClip withRev(SoundClip r, EngineRev rev) {
        return new SoundClip(r.id(), r.name(), r.category(), r.placement(), r.audioUrl(), r.start(), r.loopStart(), r.loopEnd(), r.volume(), rev,
                r.credit(), r.sourceUrl(), r.version());
    }

    private static double required(String field, Double value) {
        if (value == null) {
            throw new DomainValidationException(field, field + " is required");
        }
        return value;
    }
}
