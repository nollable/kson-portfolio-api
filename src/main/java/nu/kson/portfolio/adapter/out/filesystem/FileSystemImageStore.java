package nu.kson.portfolio.adapter.out.filesystem;

import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleImageStore;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;

/**
 * Writes images to a folder in {@code <images dir>}. The folder projects is served under /api/images/projects/, and so on.
 * Written to a temporary file first and then moved, so a half-written image is never served.
 */
public class FileSystemImageStore implements MotorcycleImageStore {

    private final Path folder;

    /** The project images. */
    public FileSystemImageStore(Path imagesDir) {
        this(imagesDir, "projects");
    }

    /** @param folderName a bare name such as motorcycles */
    public FileSystemImageStore(Path imagesDir, String folderName) {
        Path root = imagesDir.toAbsolutePath().normalize();
        this.folder = root.resolve(folderName).normalize();
        if (!root.equals(folder.getParent())) {
            throw new IllegalArgumentException("Folder name must not contain a path: " + folderName);
        }
    }

    @Override
    public void save(String fileName, byte[] content) {
        Path target = target(fileName);
        try {
            Files.createDirectories(folder);
            Path temp = Files.createTempFile(folder, ".upload-", ".tmp");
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

    @Override
    public void delete(String fileName) {
        Path target = target(fileName);
        try {
            Files.deleteIfExists(target);
        } catch (IOException e) {
            throw new UncheckedIOException("Could not delete image " + fileName, e);
        }
    }

    private Path target(String fileName) {
        Path target = folder.resolve(fileName).normalize();
        if (!folder.equals(target.getParent())) {
            throw new IllegalArgumentException("File name must not contain a path: " + fileName);
        }
        return target;
    }
}
