package nu.kson.portfolio.adapter.out.filesystem;

import nu.kson.portfolio.application.cv.port.out.CvStore;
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
 * The CV is one file, {@code <dir>/cv.pdf}. Its modification time is the upload time.
 * Written to a temporary file first and then moved, so a half-written CV is never served.
 */
public class FileSystemCvStore implements CvStore {

    static final String FILE_NAME = "cv.pdf";

    private final Path dir;
    private final Path file;

    public FileSystemCvStore(Path dir) {
        this.dir = dir.toAbsolutePath().normalize();
        this.file = this.dir.resolve(FILE_NAME);
    }

    @Override
    public void save(Cv cv) {
        try {
            Files.createDirectories(dir);
            Path temp = Files.createTempFile(dir, ".upload-", ".tmp");
            try {
                Files.write(temp, cv.content());
                Files.setLastModifiedTime(temp, FileTime.from(cv.updatedAt()));
                Files.move(temp, file, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
            } finally {
                Files.deleteIfExists(temp);
            }
        } catch (IOException e) {
            throw new UncheckedIOException("Could not save the CV", e);
        }
    }

    @Override
    public Optional<Cv> load() {
        try {
            return Optional.of(new Cv(Files.readAllBytes(file), Files.getLastModifiedTime(file).toInstant()));
        } catch (NoSuchFileException e) {
            return Optional.empty();
        } catch (IOException e) {
            throw new UncheckedIOException("Could not read the CV", e);
        }
    }

    @Override
    public Optional<Instant> updatedAt() {
        try {
            return Optional.of(Files.getLastModifiedTime(file).toInstant());
        } catch (NoSuchFileException e) {
            return Optional.empty();
        } catch (IOException e) {
            throw new UncheckedIOException("Could not read the CV", e);
        }
    }

    @Override
    public void delete() {
        try {
            Files.deleteIfExists(file);
        } catch (IOException e) {
            throw new UncheckedIOException("Could not delete the CV", e);
        }
    }
}
