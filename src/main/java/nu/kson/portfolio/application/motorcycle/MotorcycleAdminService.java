package nu.kson.portfolio.application.motorcycle;

import nu.kson.portfolio.application.motorcycle.port.in.MotorcycleAdminUseCase;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleImageStore;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleReader;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleWriter;
import nu.kson.portfolio.application.project.SlugAlreadyExistsException;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.motorcycle.GarageMotorcycle;
import nu.kson.portfolio.domain.motorcycle.GarageSpot;
import nu.kson.portfolio.domain.motorcycle.Motorcycle;
import nu.kson.portfolio.domain.motorcycle.MotorcycleDetails;
import nu.kson.portfolio.domain.motorcycle.MotorcycleProfile;
import nu.kson.portfolio.domain.motorcycle.MotorcycleStatus;
import nu.kson.portfolio.domain.project.Slug;

import java.lang.System.Logger.Level;
import java.time.Clock;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Supplier;
import java.util.stream.Collectors;

public class MotorcycleAdminService implements MotorcycleAdminUseCase {

    private static final System.Logger LOG = System.getLogger(MotorcycleAdminService.class.getName());

    private final MotorcycleReader reader;
    private final MotorcycleWriter writer;
    private final MotorcycleImageStore images;
    private final String imageUrlPrefix;
    private final Clock clock;
    private final Supplier<UUID> idGenerator;

    /** @param imageUrlPrefix where the files in {@code images} are served, ending with a slash */
    public MotorcycleAdminService(MotorcycleReader reader, MotorcycleWriter writer, MotorcycleImageStore images,
                                  String imageUrlPrefix, Clock clock, Supplier<UUID> idGenerator) {
        this.reader = reader;
        this.writer = writer;
        this.images = images;
        this.imageUrlPrefix = imageUrlPrefix;
        this.clock = clock;
        this.idGenerator = idGenerator;
    }

    @Override
    public List<MotorcycleProfile> listAllMotorcycles() {
        return reader.findAll().stream()
                .map(GarageMotorcycle::motorcycle)
                .sorted(Motorcycle.DISPLAY_ORDER)
                .map(m -> reader.findBySlug(m.slug()))
                .flatMap(Optional::stream)
                .toList();
    }

    @Override
    public MotorcycleProfile getMotorcycle(Slug slug) {
        return reader.findBySlug(slug).orElseThrow(() -> new MotorcycleNotFoundException(slug));
    }

    @Override
    public MotorcycleProfile createMotorcycle(Slug slug, MotorcycleDetails details) {
        List<Motorcycle> existing = reader.findAll().stream().map(GarageMotorcycle::motorcycle).toList();
        if (existing.stream().anyMatch(m -> m.slug().equals(slug))) {
            throw new SlugAlreadyExistsException(slug);
        }
        int last = existing.stream().map(m -> m.details().sortOrder()).max(Comparator.naturalOrder()).orElse(-1);
        writer.insert(Motorcycle.create(idGenerator.get(), slug, withSortOrder(details, last + 1), clock.instant()));
        return getMotorcycle(slug);
    }

    @Override
    public MotorcycleProfile updateMotorcycle(Slug slug, MotorcycleDetails details, long expectedVersion) {
        Motorcycle existing = getMotorcycle(slug).motorcycle();
        if (existing.version() != expectedVersion) {
            throw new MotorcycleVersionConflictException(slug, expectedVersion, existing.version());
        }
        writer.update(existing.update(withSortOrder(details, existing.details().sortOrder()), clock.instant()));
        return getMotorcycle(slug);
    }

    /** The files go last: if the database refuses, the motorcycle still has its pictures. */
    @Override
    public void deleteMotorcycle(Slug slug) {
        getMotorcycle(slug);
        writer.delete(slug).stream()
                .filter(url -> url.startsWith(imageUrlPrefix))
                .map(url -> url.substring(imageUrlPrefix.length()))
                .forEach(this::deleteFile);
    }

    /** The motorcycle is already gone, so a file that cannot be removed must not stop the others. */
    private void deleteFile(String fileName) {
        try {
            images.delete(fileName);
        } catch (RuntimeException e) {
            LOG.log(Level.WARNING, "Could not delete the motorcycle image " + fileName, e);
        }
    }

    @Override
    public void changeOrder(List<String> slugs) {
        if (slugs == null) {
            throw new DomainValidationException("slugs", "slugs is required");
        }
        Set<String> missing = reader.findAll().stream().map(g -> g.motorcycle().slug().value())
                .collect(Collectors.toCollection(HashSet::new));
        for (String slug : slugs) {
            if (!missing.remove(slug)) {
                throw new DomainValidationException("slugs", "Unknown motorcycle, or listed twice: " + slug);
            }
        }
        if (!missing.isEmpty()) {
            throw new DomainValidationException("slugs", "Missing from the order: " + String.join(", ", missing));
        }
        writer.saveOrder(slugs.stream().map(Slug::of).toList());
    }

    @Override
    public void changeSpots(Map<GarageSpot, String> spots) {
        if (spots == null) {
            throw new DomainValidationException("spots", "spots is required");
        }
        Set<String> available = reader.findAll().stream().map(GarageMotorcycle::motorcycle)
                .filter(m -> m.details().status() != MotorcycleStatus.SOLD)
                .map(m -> m.slug().value())
                .collect(Collectors.toCollection(HashSet::new));
        Map<GarageSpot, Slug> floor = new EnumMap<>(GarageSpot.class);
        spots.forEach((spot, slug) -> {
            if (!available.remove(slug)) {
                throw new DomainValidationException("spots", "Unknown or sold motorcycle, or listed twice: " + slug);
            }
            floor.put(spot, Slug.of(slug));
        });
        writer.saveSpots(floor, clock.instant());
    }

    private static MotorcycleDetails withSortOrder(MotorcycleDetails d, int sortOrder) {
        return new MotorcycleDetails(d.name(), d.modelYear(), d.summary(), d.summaryEn(), d.description(),
                d.descriptionEn(), d.status(), d.hidden(), d.acquiredYear(), d.soldYear(), d.garageSpot(),
                d.engineSound(), d.engineRecordingId(), d.fuseBox(), d.specs(), d.fallbackShape(), sortOrder);
    }
}
