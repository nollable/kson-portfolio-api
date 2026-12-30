package nu.kson.portfolio.application.motorcycle.port.in;

import nu.kson.portfolio.domain.motorcycle.GarageMotorcycle;
import nu.kson.portfolio.domain.motorcycle.LatestLogEntry;
import nu.kson.portfolio.domain.motorcycle.MotorcycleProfile;
import nu.kson.portfolio.domain.project.Slug;

import java.util.List;

/** What visitors can see. Nothing here ever tells anything about a hidden motorcycle. */
public interface MotorcycleQueryUseCase {
    List<GarageMotorcycle> listPublicMotorcycles();

    /** Throws {@code MotorcycleNotFoundException} when it is missing or hidden. */
    MotorcycleProfile getPublicMotorcycle(Slug slug);

    /** Newest first. {@code limit} is clamped to 1 to 10. */
    List<LatestLogEntry> latestPublicLogEntries(int limit);
}
