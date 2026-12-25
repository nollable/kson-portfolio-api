package nu.kson.portfolio.adapter.out.filesystem;

import nu.kson.portfolio.application.cv.port.out.CvStore;
import nu.kson.portfolio.domain.Language;
import nu.kson.portfolio.domain.cv.Cv;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.attribute.FileTime;
import java.time.Instant;
import java.util.Optional;

/**
 * One file per language, {@code <dir>/cv.pdf} for Swedish and {@code <dir>/cv-en.pdf} for English.
 * The modification time is the upload time.
 * Written to a temporary file first and then moved, so a half-written CV is never served.
 */
public class FileSystemCvStore implements CvStore {

    private final Path dir;

    public FileSystemCvStore(Path dir) {
        this.dir = dir.toAbsolutePath().normalize();
    }

    private Path file(Language language) {
        return dir.resolve(language == Language.EN ? "cv-en.pdf" : "cv.pdf");
    }

    @Override
    public void save(Language language, Cv cv) {
        try {
            Files.createDirectories(dir);
            Path temp = Files.createTempFile(dir, ".upload-", ".tmp");
            try {
                Files.write(temp, cv.content());
                Files.setLastModifiedTime(temp, FileTime.from(cv.updatedAt()));
                Files.move(temp, file(language), StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
            } finally {
                Files.deleteIfExists(temp);
            }
        } catch (IOException e) {
            throw new UncheckedIOException("Could not save the CV", e);
        }
    }

    @Override
    public Optional<Cv> load(Language language) {
        try {
            return Optional.of(new Cv(Files.readAllBytes(file(language)), Files.getLastModifiedTime(file(language)).toInstant()));
        } catch (NoSuchFileException e) {
            return Optional.empty();
        } catch (IOException e) {
            throw new UncheckedIOException("Could not read the CV", e);
        }
    }

    @Override
    public Optional<Instant> updatedAt(Language language) {
        try {
            return Optional.of(Files.getLastModifiedTime(file(language)).toInstant());
        } catch (NoSuchFileException e) {
            return Optional.empty();
        } catch (IOException e) {
            throw new UncheckedIOException("Could not read the CV", e);
        }
    }

    @Override
    public void delete(Language language) {
        try {
            Files.deleteIfExists(file(language));
        } catch (IOException e) {
            throw new UncheckedIOException("Could not delete the CV", e);
        }
    }
}
