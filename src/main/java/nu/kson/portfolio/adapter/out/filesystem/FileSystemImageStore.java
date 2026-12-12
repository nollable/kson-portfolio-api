package nu.kson.portfolio.adapter.out.filesystem;

import nu.kson.portfolio.application.project.port.out.ImageStore;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;

/**
 * Writes project images to {@code <images dir>/projects/}, the folder served under /api/images/projects/.
 * Written to a temporary file first and then moved, so a half-written image is never served.
 */
public class FileSystemImageStore implements ImageStore {

    private final Path projectsDir;

    public FileSystemImageStore(Path imagesDir) {
        this.projectsDir = imagesDir.toAbsolutePath().normalize().resolve("projects");
    }

    @Override
    public void save(String fileName, byte[] content) {
        Path target = projectsDir.resolve(fileName).normalize();
        if (!target.getParent().equals(projectsDir)) {
            throw new IllegalArgumentException("File name must not contain a path: " + fileName);
        }
        try {
            Files.createDirectories(projectsDir);
            Path temp = Files.createTempFile(projectsDir, ".upload-", ".tmp");
            try {
                Files.write(temp, content);
                Files.move(temp, target, StandardCopyOption.ATOMIC_MOVE);
            } finally {
                Files.deleteIfExists(temp);
            }
        } catch (IOException e) {
            throw new UncheckedIOException("Could not save image " + fileName, e);
        }
    }
}
