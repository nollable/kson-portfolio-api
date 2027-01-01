package nu.kson.portfolio.application.motorcycle;

import nu.kson.portfolio.application.motorcycle.port.in.MotorcycleImageAdminUseCase;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleGalleryStore;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleReader;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.motorcycle.MotorcycleImage;
import nu.kson.portfolio.domain.motorcycle.MotorcycleProfile;
import nu.kson.portfolio.domain.project.Slug;

import java.time.Clock;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.Supplier;

public class MotorcycleImageService implements MotorcycleImageAdminUseCase {

    private static final String FIELD = "images";

    private final MotorcycleReader reader;
    private final MotorcycleGalleryStore gallery;
    private final MotorcycleFiles files;
    private final Clock clock;
    private final Supplier<UUID> idGenerator;

    public MotorcycleImageService(MotorcycleReader reader, MotorcycleGalleryStore gallery, MotorcycleFiles files,
                                  Clock clock, Supplier<UUID> idGenerator) {
        this.reader = reader;
        this.gallery = gallery;
        this.files = files;
        this.clock = clock;
        this.idGenerator = idGenerator;
    }

    @Override
    public MotorcycleImage addImage(Slug slug, byte[] content) {
        UUID motorcycleId = profile(slug).motorcycle().id();
        files.requireValidSize(content);
        WebpFile photo = WebpFile.parse(content);
        AtomicReference<MotorcycleImage> added = new AtomicReference<>();
        files.save(content, "webp", imageUrl -> {
            added.set(new MotorcycleImage(idGenerator.get(), imageUrl, photo.width(), photo.height(), "", "", false));
            gallery.add(motorcycleId, added.get(), clock.instant());
        });
        return added.get();
    }

    /** The old file goes last, so that the page always has a file to show. */
    @Override
    public MotorcycleImage replaceImage(Slug slug, UUID imageId, byte[] content) {
        MotorcycleProfile profile = profile(slug);
        MotorcycleImage old = image(profile, slug, imageId);
        files.requireValidSize(content);
        WebpFile photo = WebpFile.parse(content);
        AtomicReference<MotorcycleImage> replaced = new AtomicReference<>();
        files.save(content, "webp", imageUrl -> {
            replaced.set(new MotorcycleImage(imageId, imageUrl, photo.width(), photo.height(), old.alt(), old.altEn(),
                    old.cover(), old.visibility()));
            if (!gallery.replaceFile(profile.motorcycle().id(), replaced.get())) {
                throw MotorcyclePartNotFoundException.image(slug, imageId);
            }
        });
        files.delete(old.imageUrl());
        return replaced.get();
    }

    @Override
    public void updateGallery(Slug slug, List<ImageTexts> images) {
        MotorcycleProfile profile = profile(slug);
        Map<UUID, MotorcycleImage> left = new LinkedHashMap<>();
        profile.images().forEach(i -> left.put(i.id(), i));
        List<MotorcycleImage> updated = new ArrayList<>();
        for (ImageTexts texts : images) {
            MotorcycleImage image = left.remove(texts.id());
            if (image == null) {
                throw new DomainValidationException(FIELD, "Unknown image, or the same one twice: " + texts.id());
            }
            updated.add(new MotorcycleImage(image.id(), image.imageUrl(), image.width(), image.height(), texts.alt(),
                    texts.altEn(), texts.cover(), texts.visibility() == null ? image.visibility() : texts.visibility()));
        }
        if (!left.isEmpty()) {
            throw new DomainValidationException(FIELD, "Every image must be in the list. Missing: " + left.keySet());
        }
        if (updated.stream().filter(MotorcycleImage::cover).count() > 1) {
            throw new DomainValidationException("cover", "Only one image can be the cover");
        }
        gallery.update(profile.motorcycle().id(), updated);
    }

    /** The row goes first: a file without a row is never shown, a row without its file is a broken image. */
    @Override
    public void deleteImage(Slug slug, UUID imageId) {
        MotorcycleProfile profile = profile(slug);
        MotorcycleImage image = image(profile, slug, imageId);
        gallery.delete(profile.motorcycle().id(), imageId);
        files.delete(image.imageUrl());
    }

    private static MotorcycleImage image(MotorcycleProfile profile, Slug slug, UUID imageId) {
        return profile.images().stream().filter(i -> i.id().equals(imageId)).findFirst()
                .orElseThrow(() -> MotorcyclePartNotFoundException.image(slug, imageId));
    }

    private MotorcycleProfile profile(Slug slug) {
        return reader.findBySlug(slug).orElseThrow(() -> new MotorcycleNotFoundException(slug));
    }
}
