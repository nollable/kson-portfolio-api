package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.TestcontainersConfiguration;
import nu.kson.portfolio.adapter.out.filesystem.FileSystemImageStore;
import nu.kson.portfolio.application.motorcycle.MotorcycleAdminService;
import nu.kson.portfolio.application.motorcycle.MotorcycleVersionConflictException;
import nu.kson.portfolio.application.motorcycle.port.in.MotorcycleAdminUseCase;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleWriter;
import nu.kson.portfolio.application.project.SlugAlreadyExistsException;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.motorcycle.EngineSound;
import nu.kson.portfolio.domain.motorcycle.FallbackShape;
import nu.kson.portfolio.domain.motorcycle.GarageMotorcycle;
import nu.kson.portfolio.domain.motorcycle.GarageSpot;
import nu.kson.portfolio.domain.motorcycle.Motorcycle;
import nu.kson.portfolio.domain.motorcycle.MotorcycleDetails;
import nu.kson.portfolio.domain.motorcycle.MotorcycleStatus;
import nu.kson.portfolio.domain.motorcycle.SpecRow;
import nu.kson.portfolio.domain.project.Slug;
import nu.kson.portfolio.support.TestMotorcycles;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static nu.kson.portfolio.support.TestMotorcycles.NOW;
import static nu.kson.portfolio.support.TestMotorcycles.motorcycle;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Against Postgres in Testcontainers, with real commits: what is rolled back, and what happens after the commit, cannot be
 * seen inside a test transaction. Every test puts back what it changed.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class MotorcycleWriterJdbcAdapterTest {

    private static final Slug SLUG = Slug.of("writer-test-bike");
    /** The motorcycles from the migrations are created when the container starts, and nothing can change before that. */
    private static final Instant LATER = Instant.parse("2100-01-01T10:00:00Z");
    private static final MotorcycleDetails EVERYTHING = new MotorcycleDetails("KTM", 2010, "S", "S en", "D", "D en",
            MotorcycleStatus.SOLD, true, 2015, 2019, null, EngineSound.SINGLE, null, true,
            List.of(new SpecRow("Växlar", "Gears", "6", ""), new SpecRow("Motor", "", "654 cc", "")),
            FallbackShape.SPORT, 99);

    private final MotorcycleWriter writer;
    private final MotorcycleJdbcAdapter reader;
    private final MotorcycleAdminUseCase admin;
    private final JdbcClient jdbc;

    @TempDir
    private Path imagesDir;

    @Autowired
    MotorcycleWriterJdbcAdapterTest(MotorcycleWriter writer, MotorcycleJdbcAdapter reader, MotorcycleAdminUseCase admin,
                                    JdbcClient jdbc) {
        this.writer = writer;
        this.reader = reader;
        this.admin = admin;
        this.jdbc = jdbc;
    }

    @AfterEach
    void removeTestMotorcycle() {
        writer.delete(SLUG);
    }

    private Motorcycle insert(MotorcycleDetails details) {
        writer.insert(Motorcycle.create(UUID.randomUUID(), SLUG, details, NOW));
        return stored();
    }

    private Motorcycle stored() {
        return reader.findBySlug(SLUG).orElseThrow().motorcycle();
    }

    private List<String> slugsInOrder() {
        return jdbc.sql("select slug from motorcycle order by sort_order, slug").query(String.class).list();
    }

    private void addFile(UUID motorcycle, String table, String columns, String values, String name) throws Exception {
        Files.createDirectories(imagesDir.resolve("motorcycles"));
        Files.createFile(imagesDir.resolve("motorcycles").resolve(name));
        jdbc.sql("insert into " + table + " (id, motorcycle_id, image_url, created_at, " + columns
                        + ") values (gen_random_uuid(), :id, :url, now(), " + values + ")")
                .param("id", motorcycle).param("url", "/api/images/motorcycles/" + name).update();
    }

    @Test
    void insertStoresEveryField() {
        Motorcycle motorcycle = insert(EVERYTHING);
        assertThat(motorcycle.details()).isEqualTo(EVERYTHING);
        assertThat(motorcycle.version()).isZero();
        assertThat(motorcycle.createdAt()).isEqualTo(NOW);
    }

    @Test
    void theDatabaseStopsATakenSlug() {
        insert(EVERYTHING);
        assertThatThrownBy(() -> insert(EVERYTHING)).isInstanceOf(SlugAlreadyExistsException.class);
    }

    @Test
    void updateStoresEveryFieldExceptTheOrder() {
        Motorcycle before = insert(motorcycle().sortOrder(50).details());

        writer.update(before.update(EVERYTHING, NOW.plusSeconds(60)));

        Motorcycle after = stored();
        assertThat(after.details()).usingRecursiveComparison().ignoringFields("sortOrder").isEqualTo(EVERYTHING);
        assertThat(after.details().sortOrder()).isEqualTo(50);
        assertThat(after.version()).isEqualTo(1);
        assertThat(after.updatedAt()).isEqualTo(NOW.plusSeconds(60));
    }

    @Test
    void theSpotIsStoredAndIsFreeAgainWhenTheMotorcycleIsSold() {
        TestMotorcycles details = motorcycle().spot(GarageSpot.RIGHT_3);
        Motorcycle inGarage = insert(details.details());
        assertThat(inGarage.details().garageSpot()).isEqualTo(GarageSpot.RIGHT_3);

        writer.update(inGarage.update(details.sold(null).details(), NOW));

        assertThat(jdbc.sql("select count(*) from motorcycle where garage_spot = 'RIGHT_3'").query(Long.class).single())
                .isZero();
    }

    /** suzuki-gs-1000-1982 is on the lift from the migrations. */
    @Test
    void aNewMotorcycleCannotTakeASpotThatIsTaken() {
        assertThatThrownBy(() -> insert(motorcycle().spot(GarageSpot.LIFT).details()))
                .isInstanceOf(DomainValidationException.class).extracting("field").isEqualTo("garageSpot");
        assertThat(reader.findBySlug(SLUG)).isEmpty();
    }

    @Test
    void aMotorcycleCannotMoveToASpotThatIsTaken() {
        Motorcycle before = insert(motorcycle().details());
        assertThatThrownBy(() -> writer.update(before.update(motorcycle().spot(GarageSpot.LIFT).details(), NOW)))
                .isInstanceOf(DomainValidationException.class).extracting("field").isEqualTo("garageSpot");
        assertThat(stored()).isEqualTo(before);
    }

    @Test
    void theDatabaseStopsAnOldVersion() {
        Motorcycle old = insert(motorcycle().details());
        writer.update(old.update(motorcycle().details(), NOW));
        Motorcycle current = stored();

        assertThatThrownBy(() -> writer.update(old.update(EVERYTHING, NOW)))
                .isInstanceOf(MotorcycleVersionConflictException.class);
        assertThat(stored()).isEqualTo(current);
    }

    @Test
    void deleteRemovesTheRowsAndTheFiles() throws Exception {
        UUID id = insert(EVERYTHING).id();
        addFile(id, "motorcycle_image", "width, height", "1, 1", "photo.webp");
        addFile(id, "motorcycle_sprite", "is_current", "true", "sprite.png");
        addFile(id, "motorcycle_sprite", "is_current", "false", "old-sprite.png");
        Path other = Files.createFile(imagesDir.resolve("motorcycles/other-bike.webp"));

        new MotorcycleAdminService(reader, writer, new FileSystemImageStore(imagesDir, "motorcycles"),
                "/api/images/motorcycles/", Clock.fixed(NOW, ZoneOffset.UTC), UUID::randomUUID).deleteMotorcycle(SLUG);

        assertThat(jdbc.sql("""
                        select (select count(*) from motorcycle where id = :id)
                             + (select count(*) from motorcycle_image where motorcycle_id = :id)
                             + (select count(*) from motorcycle_sprite where motorcycle_id = :id)""")
                .param("id", id).query(Long.class).single()).isZero();
        try (var left = Files.list(imagesDir.resolve("motorcycles"))) {
            assertThat(left).containsExactly(other);
        }
    }

    @Test
    void changesTheOrderAndKeepsTheVersions() {
        insert(EVERYTHING);
        List<String> before = slugsInOrder();
        List<String> reversed = before.reversed();
        try {
            admin.changeOrder(reversed);
            assertThat(slugsInOrder()).isEqualTo(reversed);
            assertThat(stored().version()).isZero();
        } finally {
            admin.changeOrder(before);
        }
    }

    /** As when a motorcycle is deleted between the check in the service and the save. */
    @Test
    void anOrderThatCannotBeSavedInFullIsRolledBack() {
        insert(EVERYTHING);
        List<String> before = slugsInOrder();
        List<Slug> order = new ArrayList<>(before.reversed().stream().map(Slug::of).toList());
        order.add(Slug.of("just-deleted"));

        assertThatThrownBy(() -> writer.saveOrder(order)).isInstanceOf(DomainValidationException.class);
        assertThat(slugsInOrder()).isEqualTo(before);
    }

    private Map<GarageSpot, Slug> floor() {
        Map<GarageSpot, Slug> floor = new EnumMap<>(GarageSpot.class);
        reader.findAll().stream().map(GarageMotorcycle::motorcycle).filter(m -> m.details().garageSpot() != null)
                .forEach(m -> floor.put(m.details().garageSpot(), m.slug()));
        return floor;
    }

    private long version(Slug slug) {
        return reader.findBySlug(slug).orElseThrow().motorcycle().version();
    }

    @Test
    void twoMotorcyclesTradePlaces() {
        Map<GarageSpot, Slug> before = floor();
        Slug onTheLift = before.get(GarageSpot.LIFT);
        insert(motorcycle().details());
        Map<GarageSpot, Slug> first = new EnumMap<>(before);
        first.put(GarageSpot.RIGHT_3, SLUG);
        Map<GarageSpot, Slug> traded = new EnumMap<>(before);
        traded.put(GarageSpot.RIGHT_3, onTheLift);
        traded.put(GarageSpot.LIFT, SLUG);
        try {
            writer.saveSpots(first, LATER);
            writer.saveSpots(traded, LATER.plusSeconds(60));

            assertThat(floor()).isEqualTo(traded);
            assertThat(stored().version()).isEqualTo(2);
            assertThat(stored().updatedAt()).isEqualTo(LATER.plusSeconds(60));
        } finally {
            writer.saveSpots(before, LATER);
        }
    }

    @Test
    void aMotorcycleThatStaysKeepsItsVersion() {
        Map<GarageSpot, Slug> before = floor();
        Slug onTheLift = before.get(GarageSpot.LIFT);
        long version = version(onTheLift);
        insert(motorcycle().spot(GarageSpot.RIGHT_3).details());

        writer.saveSpots(before, LATER);

        assertThat(version(onTheLift)).isEqualTo(version);
        assertThat(stored().details().garageSpot()).isNull();
        assertThat(stored().version()).isEqualTo(1);
    }

    /** As when it is sold between the check in the service and the save. */
    @Test
    void aFloorWithASoldMotorcycleIsRolledBack() {
        Map<GarageSpot, Slug> before = floor();
        insert(EVERYTHING);

        assertThatThrownBy(() -> writer.saveSpots(Map.of(GarageSpot.LIFT, SLUG), LATER))
                .isInstanceOf(DomainValidationException.class).extracting("field").isEqualTo("spots");
        assertThat(floor()).isEqualTo(before);
    }
}
