package nu.kson.portfolio.application.motorcycle;

import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleGalleryStore;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleImageStore;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleSpriteStore;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.motorcycle.Lamp;
import nu.kson.portfolio.domain.motorcycle.MotorcycleImage;
import nu.kson.portfolio.domain.motorcycle.Sprite;
import nu.kson.portfolio.domain.motorcycle.Wheels;
import nu.kson.portfolio.domain.project.Slug;
import nu.kson.portfolio.support.InMemoryMotorcycleReader;
import nu.kson.portfolio.support.TestImages;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static nu.kson.portfolio.support.TestMotorcycles.motorcycle;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** The files, with a database that can fail. The rest is in MotorcycleMediaEndToEndTest. */
class MotorcycleUploadTest {

    private static final Slug SLUG = Slug.of("gs-550");
    private static final UUID ID = UUID.fromString("00000000-0000-0000-0000-000000000001");
    private static final String BUNDLED = "/sprites/mc/gs-550.png";

    private final Map<String, byte[]> saved = new HashMap<>();
    private final FakeDatabase database = new FakeDatabase();
    private final InMemoryMotorcycleReader reader = new InMemoryMotorcycleReader();
    private MotorcycleImageService images;
    private MotorcycleSpriteService sprites;

    @BeforeEach
    void setUp() {
        MotorcycleImageStore store = new MotorcycleImageStore() {
            @Override
            public void save(String fileName, byte[] content) {
                saved.put(fileName, content);
            }

            @Override
            public void delete(String fileName) {
                saved.remove(fileName);
            }
        };
        Clock clock = Clock.fixed(Instant.parse("2026-01-01T10:00:00Z"), ZoneOffset.UTC);
        MotorcycleFiles files = new MotorcycleFiles(store, () -> ID, 1024, "/api/images/motorcycles/");
        images = new MotorcycleImageService(reader, database, files, clock, UUID::randomUUID);
        sprites = new MotorcycleSpriteService(reader, database, files, clock, UUID::randomUUID);
        reader.add(motorcycle().withSlug("gs-550"));
    }

    @Test
    void savesAPhotoUnderARandomNameWithItsSize() {
        MotorcycleImage image = images.addImage(SLUG, TestImages.webp("lossy"));

        assertThat(image.imageUrl()).isEqualTo("/api/images/motorcycles/" + ID + ".webp");
        assertThat(List.of(image.width(), image.height())).containsExactly(40, 30);
        assertThat(saved).containsOnlyKeys(ID + ".webp");
    }

    @Test
    void removesThePhotoWhenTheDatabaseFails() {
        database.failing = true;

        assertThatThrownBy(() -> images.addImage(SLUG, TestImages.webp("lossy"))).isSameAs(FakeDatabase.FAILURE);
        assertThat(database.fileExistedWhenItFailed).isTrue();
        assertThat(saved).isEmpty();
    }

    @Test
    void keepsTheOldPhotoWhenTheDatabaseFailsDuringAReplacement() {
        UUID imageId = UUID.randomUUID();
        reader.add(motorcycle().withSlug("edited"), null,
                List.of(new MotorcycleImage(imageId, "/api/images/motorcycles/old.webp", 40, 30, "", "", false)));
        saved.put("old.webp", new byte[]{1});
        database.failing = true;

        assertThatThrownBy(() -> images.replaceImage(Slug.of("edited"), imageId, TestImages.webp("lossy")))
                .isSameAs(FakeDatabase.FAILURE);
        assertThat(saved).containsOnlyKeys("old.webp");
    }

    @Test
    void removesTheSpriteWhenTheDatabaseFails() {
        database.failing = true;

        assertThatThrownBy(() -> sprites.replaceSprite(SLUG, TestImages.png(120, 64), null)).isSameAs(FakeDatabase.FAILURE);
        assertThat(database.fileExistedWhenItFailed).isTrue();
        assertThat(saved).isEmpty();
    }

    @Test
    void refusesAFileOverTheLimit() {
        assertThatThrownBy(() -> images.addImage(SLUG, new byte[1025]))
                .isInstanceOf(DomainValidationException.class).hasMessageContaining("must not exceed")
                .extracting("field").isEqualTo("file");
    }

    @Test
    void refusesAnEmptyFile() {
        assertThatThrownBy(() -> sprites.replaceSprite(SLUG, new byte[0], null))
                .isInstanceOf(DomainValidationException.class).hasMessage("The file is empty");
    }

    @Test
    void refusesAPngCutOffInItsHeader() {
        byte[] start = Arrays.copyOf(TestImages.png(120, 64), 20);
        assertThatThrownBy(() -> sprites.replaceSprite(SLUG, start, null))
                .isInstanceOf(DomainValidationException.class).extracting("field").isEqualTo("file");
    }

    @Test
    void neverDeletesAPictureThatComesWithTheSite() {
        UUID imageId = UUID.randomUUID();
        reader.add(motorcycle().withSlug("bundled"), null,
                List.of(new MotorcycleImage(imageId, BUNDLED, 120, 64, "", "", false)));
        saved.put("gs-550.png", new byte[]{1});

        images.deleteImage(Slug.of("bundled"), imageId);

        assertThat(saved).containsKey("gs-550.png");
    }

    /** Remembers nothing. Can fail like a database that is down. */
    private class FakeDatabase implements MotorcycleGalleryStore, MotorcycleSpriteStore {
        private static final IllegalStateException FAILURE = new IllegalStateException("The database is down");
        private boolean failing;
        private boolean fileExistedWhenItFailed;

        private void failIfDown() {
            if (failing) {
                fileExistedWhenItFailed = !saved.isEmpty();
                throw FAILURE;
            }
        }

        @Override
        public void add(UUID motorcycleId, MotorcycleImage image, Instant at) {
            failIfDown();
        }

        @Override
        public void update(UUID motorcycleId, List<MotorcycleImage> images) {
        }

        @Override
        public boolean replaceFile(UUID motorcycleId, MotorcycleImage image) {
            failIfDown();
            return true;
        }

        @Override
        public void delete(UUID motorcycleId, UUID imageId) {
        }

        @Override
        public void addCurrent(UUID id, UUID motorcycleId, Sprite sprite, Instant at) {
            failIfDown();
        }

        @Override
        public boolean updateLamp(UUID motorcycleId, Lamp lamp) {
            return true;
        }

        @Override
        public boolean updateWheels(UUID motorcycleId, Wheels wheels) {
            return true;
        }

        @Override
        public void clearCurrent(UUID motorcycleId) {
        }
    }
}
