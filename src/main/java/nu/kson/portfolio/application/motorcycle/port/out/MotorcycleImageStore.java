package nu.kson.portfolio.application.motorcycle.port.out;

import nu.kson.portfolio.application.project.port.out.ImageStore;

/** Files for motorcycles can also be removed, when a photo or the whole motorcycle is deleted. */
public interface MotorcycleImageStore extends ImageStore {
    /** {@code fileName} is a bare name such as abc.webp. A file that is already gone is not an error. */
    void delete(String fileName);
}
