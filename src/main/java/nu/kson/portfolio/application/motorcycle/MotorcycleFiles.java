package nu.kson.portfolio.application.motorcycle;

import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleImageStore;
import nu.kson.portfolio.domain.DomainValidationException;

import java.util.UUID;
import java.util.function.Consumer;
import java.util.function.Supplier;

/**
 * The uploaded files. Saved under a random name, so the client's file name can neither point outside the folder nor
 * overwrite another file.
 */
public class MotorcycleFiles {

    private final MotorcycleImageStore store;
    private final Supplier<UUID> idGenerator;
    private final long maxBytes;
    private final String publicPrefix;

    /** @param publicPrefix the path the files are served under, /api/images/motorcycles/ */
    public MotorcycleFiles(MotorcycleImageStore store, Supplier<UUID> idGenerator, long maxBytes, String publicPrefix) {
        this.store = store;
        this.idGenerator = idGenerator;
        this.maxBytes = maxBytes;
        this.publicPrefix = publicPrefix;
    }

    void requireValidSize(byte[] content) {
        if (content == null || content.length == 0) {
            throw new DomainValidationException("file", "The file is empty");
        }
        if (content.length > maxBytes) {
            throw new DomainValidationException("file", "The image must not exceed " + (maxBytes / (1024 * 1024)) + " MB");
        }
    }

    /** Saves the file and gives its address to {@code saveRow}. If that fails, the file is removed again. */
    void save(byte[] content, String extension, Consumer<String> saveRow) {
        String fileName = idGenerator.get() + "." + extension;
        store.save(fileName, content);
        try {
            saveRow.accept(publicPrefix + fileName);
        } catch (RuntimeException e) {
            try {
                store.delete(fileName);
            } catch (RuntimeException deleteFailed) {
                e.addSuppressed(deleteFailed);
            }
            throw e;
        }
    }

    /** Does nothing for a picture that comes with the site, such as those in /sprites/mc/. */
    void delete(String imageUrl) {
        if (imageUrl.startsWith(publicPrefix)) {
            store.delete(imageUrl.substring(publicPrefix.length()));
        }
    }
}
