package nu.kson.portfolio.application.project.port.out;

public interface ImageStore {
    /** Saves the file under the project image folder. {@code fileName} is a bare name such as abc.webp. */
    void save(String fileName, byte[] content);
}
