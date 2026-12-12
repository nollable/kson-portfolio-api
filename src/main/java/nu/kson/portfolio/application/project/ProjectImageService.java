package nu.kson.portfolio.application.project;

import nu.kson.portfolio.application.project.port.in.UploadProjectImageUseCase;
import nu.kson.portfolio.application.project.port.out.ImageStore;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.project.ImageFormat;

import java.util.UUID;
import java.util.function.Supplier;

/**
 * Saves uploaded project images under a random name. The client's file name is never used, so it cannot
 * point outside the folder or overwrite another image.
 */
public class ProjectImageService implements UploadProjectImageUseCase {

    private final ImageStore store;
    private final Supplier<UUID> idGenerator;
    private final long maxBytes;
    private final String publicPrefix;

    /** @param publicPrefix the path images are served under, e.g. /api/images/projects/ */
    public ProjectImageService(ImageStore store, Supplier<UUID> idGenerator, long maxBytes, String publicPrefix) {
        this.store = store;
        this.idGenerator = idGenerator;
        this.maxBytes = maxBytes;
        this.publicPrefix = publicPrefix.endsWith("/") ? publicPrefix : publicPrefix + "/";
    }

    @Override
    public String uploadImage(byte[] content) {
        if (content == null || content.length == 0) {
            throw new DomainValidationException("file", "The file is empty");
        }
        if (content.length > maxBytes) {
            throw new DomainValidationException("file", "The image must not exceed " + (maxBytes / (1024 * 1024)) + " MB");
        }
        ImageFormat format = ImageFormat.detect(content).orElseThrow(() ->
                new DomainValidationException("file", "Only PNG, JPEG, WebP and GIF images are allowed"));
        String fileName = idGenerator.get() + "." + format.extension();
        store.save(fileName, content);
        return publicPrefix + fileName;
    }
}
