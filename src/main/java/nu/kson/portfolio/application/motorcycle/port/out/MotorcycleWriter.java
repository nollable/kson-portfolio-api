package nu.kson.portfolio.application.motorcycle.port.out;

import nu.kson.portfolio.domain.motorcycle.Motorcycle;
import nu.kson.portfolio.domain.project.Slug;

import java.util.List;

/** Every method is one transaction, which is committed when the method returns. */
public interface MotorcycleWriter {
    /** Throws {@code SlugAlreadyExistsException} if the slug is taken. */
    void insert(Motorcycle motorcycle);

    /**
     * Saves everything but the sort order, and increments the version. Throws {@code MotorcycleVersionConflictException}
     * if the version in {@code motorcycle} is no longer the stored one.
     */
    void update(Motorcycle motorcycle);

    /** Returns the addresses of all pictures that belonged to it, older sprites included. Empty if it was already gone. */
    List<String> delete(Slug slug);

    /** The version stays, since the order is not part of what the form saves. */
    void saveOrder(List<Slug> slugs);
}
