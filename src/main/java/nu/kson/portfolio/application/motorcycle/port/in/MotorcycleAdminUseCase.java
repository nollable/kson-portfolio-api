package nu.kson.portfolio.application.motorcycle.port.in;

import nu.kson.portfolio.domain.motorcycle.GarageSpot;
import nu.kson.portfolio.domain.motorcycle.MotorcycleDetails;
import nu.kson.portfolio.domain.motorcycle.MotorcycleProfile;
import nu.kson.portfolio.domain.project.Slug;

import java.util.List;
import java.util.Map;

/** Manages the motorcycles, hidden ones included. The sort order is only changed by {@link #changeOrder}. */
public interface MotorcycleAdminUseCase {
    /** In the same order as in the garage. */
    List<MotorcycleProfile> listAllMotorcycles();

    MotorcycleProfile getMotorcycle(Slug slug);

    /** Placed last. The sort order in {@code details} is ignored. */
    MotorcycleProfile createMotorcycle(Slug slug, MotorcycleDetails details);

    /**
     * Keeps the sort order, whatever {@code details} says. Throws {@code MotorcycleVersionConflictException} if
     * {@code expectedVersion} is not the current version.
     */
    MotorcycleProfile updateMotorcycle(Slug slug, MotorcycleDetails details, long expectedVersion);

    /** Deletes the motorcycle with everything that belongs to it, uploaded files included. */
    void deleteMotorcycle(Slug slug);

    /** {@code slugs} must hold every motorcycle exactly once, otherwise nothing is changed. */
    void changeOrder(List<String> slugs);

    /**
     * The whole floor at once, so that two motorcycles can trade places. A spot that is left out becomes empty.
     * Nothing is changed if a motorcycle is unknown, sold or listed twice.
     */
    void changeSpots(Map<GarageSpot, String> spots);
}
