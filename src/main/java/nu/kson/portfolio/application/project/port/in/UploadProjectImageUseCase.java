package nu.kson.portfolio.application.project.port.in;

public interface UploadProjectImageUseCase {
    /**
     * Saves a project image and returns the path it is served at, e.g. /api/images/projects/1f0c....webp.
     * Throws {@code DomainValidationException} (field "file") when the file is empty, too big or not an image.
     */
    String uploadImage(byte[] content);
}
