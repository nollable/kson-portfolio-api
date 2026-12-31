package nu.kson.portfolio.application.motorcycle;

import nu.kson.portfolio.application.motorcycle.port.in.SoundAdminUseCase;
import nu.kson.portfolio.application.motorcycle.port.in.SoundQueryUseCase;
import nu.kson.portfolio.application.motorcycle.port.out.SoundStore;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.motorcycle.AudioFormat;
import nu.kson.portfolio.domain.motorcycle.SoundCategory;
import nu.kson.portfolio.domain.motorcycle.SoundClip;
import nu.kson.portfolio.domain.motorcycle.SoundPart;

import java.lang.System.Logger.Level;
import java.time.Clock;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.function.Supplier;
import java.util.stream.Collectors;
import java.util.stream.Stream;

public class SoundService implements SoundAdminUseCase, SoundQueryUseCase {

    private static final System.Logger LOG = System.getLogger(SoundService.class.getName());

    private final SoundStore sounds;
    private final MotorcycleFiles files;
    private final Clock clock;
    private final Supplier<UUID> idGenerator;

    public SoundService(SoundStore sounds, MotorcycleFiles files, Clock clock, Supplier<UUID> idGenerator) {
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
        files.save(content, extension(content), url -> sounds.add(clip(id, draft, url, Set.of(), 0), clock.instant()));
        return get(id);
    }

    @Override
    public SoundClip updateSound(UUID id, SoundDraft draft, long expectedVersion) {
        SoundClip before = get(id);
        SoundClip after = update(clip(id, draft, before.audioUrl(), files(before), expectedVersion));
        deleteUnused(before, after);
        return after;
    }

    @Override
    public SoundClip replaceAudio(UUID id, byte[] content, Loop loop) {
        SoundClip r = get(id);
        saveFile(content, url -> new SoundClip(id, r.name(), r.category(), r.placement(), url, loop.start(), loop.startEnd(),
                loop.loopStart(), loop.loopEnd(), r.volume(), ownFile(r, r.rev()), ownFile(r, r.leave()), r.credit(),
                r.sourceUrl(), r.version()));
        return withoutUnused(r);
    }

    @Override
    public SoundClip putPart(UUID id, EnginePart part, byte[] content, double start, double end) {
        SoundClip r = get(id);
        if (r.category() != SoundCategory.ENGINE) {
            throw new DomainValidationException("category", "Only an engine has parts");
        }
        saveFile(content, url -> {
            SoundPart added = new SoundPart(url, start, end);
            return withParts(r, part == EnginePart.REV ? added : r.rev(), part == EnginePart.LEAVE ? added : r.leave());
        });
        return withoutUnused(r);
    }

    /** The row goes first: a file without a row is never heard, a row without its file is silent. */
    @Override
    public void deleteSound(UUID id) {
        SoundClip r = get(id);
        sounds.delete(id);
        files(r).forEach(this::deleteFile);
    }

    private SoundClip withoutUnused(SoundClip before) {
        SoundClip after = get(before.id());
        deleteUnused(before, after);
        return after;
    }

    private void deleteUnused(SoundClip before, SoundClip after) {
        Set<String> used = files(after);
        files(before).stream().filter(url -> !used.contains(url)).forEach(this::deleteFile);
    }

    /** Often only one, since the parts can be in the same file. */
    private static Set<String> files(SoundClip r) {
        return Stream.of(r.audioUrl(), r.rev() == null ? null : r.rev().audioUrl(), r.leave() == null ? null : r.leave().audioUrl())
                .filter(Objects::nonNull).collect(Collectors.toSet());
    }

    private static SoundPart ownFile(SoundClip r, SoundPart part) {
        return part == null || part.audioUrl().equals(r.audioUrl()) ? null : part;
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

    private static SoundClip clip(UUID id, SoundDraft d, String audioUrl, Set<String> ownFiles, long version) {
        return new SoundClip(id, d.name(), d.category(), d.placement(), audioUrl, d.loop().start(), d.loop().startEnd(),
                d.loop().loopStart(), d.loop().loopEnd(), d.volume(), part(d.rev(), audioUrl, ownFiles),
                part(d.leave(), audioUrl, ownFiles), d.credit(), d.sourceUrl(), version);
    }

    /** A part can only keep a file that the engine already has. Another address could belong to another sound. */
    private static SoundPart part(PartDraft d, String audioUrl, Set<String> ownFiles) {
        if (d == null) {
            return null;
        }
        if (d.audioUrl() != null && !d.audioUrl().equals(audioUrl) && !ownFiles.contains(d.audioUrl())) {
            throw new DomainValidationException("audioUrl", "The file does not belong to this sound");
        }
        return new SoundPart(d.audioUrl() == null ? audioUrl : d.audioUrl(), d.start(), d.end());
    }

    private static SoundClip withParts(SoundClip r, SoundPart rev, SoundPart leave) {
        return new SoundClip(r.id(), r.name(), r.category(), r.placement(), r.audioUrl(), r.start(), r.startEnd(),
                r.loopStart(), r.loopEnd(), r.volume(), rev, leave, r.credit(), r.sourceUrl(), r.version());
    }
}
