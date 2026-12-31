package nu.kson.portfolio.application.motorcycle;

import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleImageStore;
import nu.kson.portfolio.application.project.SlugAlreadyExistsException;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.motorcycle.GarageMotorcycle;
import nu.kson.portfolio.domain.motorcycle.GarageSpot;
import nu.kson.portfolio.domain.motorcycle.MotorcycleImage;
import nu.kson.portfolio.domain.motorcycle.MotorcycleProfile;
import nu.kson.portfolio.domain.motorcycle.Sprite;
import nu.kson.portfolio.domain.project.Slug;
import nu.kson.portfolio.support.InMemoryMotorcycleStore;
import nu.kson.portfolio.support.TestMotorcycles;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static nu.kson.portfolio.support.InMemoryMotorcycleStore.withVersion;
import static nu.kson.portfolio.support.TestMotorcycles.motorcycle;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MotorcycleAdminServiceTest {

    private static final Instant LATER = Instant.parse("2026-02-01T10:00:00Z");
    private static final Slug GS = Slug.of("gs-550");

    private final InMemoryMotorcycleStore store = new InMemoryMotorcycleStore();
    private final FakeImageStore files = new FakeImageStore();
    private final MotorcycleAdminService service = new MotorcycleAdminService(store, store, files,
            "/api/images/motorcycles/", Clock.fixed(LATER, ZoneOffset.UTC), UUID::randomUUID);

    private static final class FakeImageStore implements MotorcycleImageStore {
        final List<String> deleted = new ArrayList<>();

        @Override
        public void save(String fileName, byte[] content) {
            throw new UnsupportedOperationException();
        }

        @Override
        public void delete(String fileName) {
            if (fileName.startsWith("broken")) {
                throw new IllegalStateException("Disk error");
            }
            deleted.add(fileName);
        }
    }

    private void given(String slug, TestMotorcycles motorcycle) {
        given(slug, motorcycle, null);
    }

    private void given(String slug, TestMotorcycles motorcycle, String spriteUrl, String... imageUrls) {
        store.add(new MotorcycleProfile(new GarageMotorcycle(withVersion(motorcycle.withSlug(slug), 0),
                spriteUrl == null ? null : new Sprite(spriteUrl, null, null)),
                Arrays.stream(imageUrls).map(u -> new MotorcycleImage(UUID.randomUUID(), u, 1, 1, "", "", false)).toList(),
                List.of()));
    }

    private void givenThree() {
        given("bike-a", motorcycle().sortOrder(0));
        given("bike-b", motorcycle().sortOrder(1).hidden());
        given("bike-c", motorcycle().sortOrder(2).sold(null));
    }

    @Test
    void listsHiddenMotorcyclesInGarageOrder() {
        given("sold-bike", motorcycle().sold(2019));
        given("second", motorcycle().sortOrder(2));
        given("first", motorcycle().sortOrder(1).hidden());

        assertThat(service.listAllMotorcycles()).extracting(p -> p.motorcycle().slug().value())
                .containsExactly("first", "second", "sold-bike");
    }

    @Test
    void theFirstMotorcycleGetsSortOrderZero() {
        assertThat(service.createMotorcycle(GS, motorcycle().details()).motorcycle().details().sortOrder()).isZero();
    }

    @Test
    void aNewMotorcycleIsPlacedLast() {
        given("other", motorcycle().sortOrder(4));
        assertThat(service.createMotorcycle(GS, motorcycle().details()).motorcycle().details().sortOrder()).isEqualTo(5);
    }

    @Test
    void rejectsATakenSlug() {
        given("gs-550", motorcycle());
        assertThatThrownBy(() -> service.createMotorcycle(GS, motorcycle().details()))
                .isInstanceOf(SlugAlreadyExistsException.class);
    }

    @Test
    void updateKeepsTheSortOrderAndSlug() {
        given("gs-550", motorcycle().sortOrder(3));

        var updated = service.updateMotorcycle(GS, motorcycle().sortOrder(9).details(), 0).motorcycle();

        assertThat(updated.details().sortOrder()).isEqualTo(3);
        assertThat(updated.slug()).isEqualTo(GS);
        assertThat(updated.version()).isEqualTo(1);
        assertThat(updated.updatedAt()).isEqualTo(LATER);
    }

    @Test
    void updateWithAnOldVersionChangesNothing() {
        given("gs-550", motorcycle());
        service.updateMotorcycle(GS, motorcycle().details(), 0);
        MotorcycleProfile before = service.getMotorcycle(GS);

        assertThatThrownBy(() -> service.updateMotorcycle(GS, motorcycle().hidden().details(), 0))
                .isInstanceOfSatisfying(MotorcycleVersionConflictException.class,
                        e -> assertThat(e.getCurrentVersion()).isEqualTo(1));
        assertThat(service.getMotorcycle(GS)).isEqualTo(before);
    }

    @Test
    void deleteRemovesUploadedFiles() {
        given("gs-550", motorcycle(), "/api/images/motorcycles/sprite.png", "/api/images/motorcycles/a.webp");
        service.deleteMotorcycle(GS);
        assertThat(files.deleted).containsExactlyInAnyOrder("sprite.png", "a.webp");
        assertThat(store.findBySlug(GS)).isEmpty();
    }

    @Test
    void deleteNeverTouchesFilesOutsideTheUploadFolder() {
        given("gs-550", motorcycle(), "/sprites/mc/gs-550.png", "/api/images/projects/a.webp");
        service.deleteMotorcycle(GS);
        assertThat(files.deleted).isEmpty();
    }

    @Test
    void theFilesStayWhenTheDatabaseFails() {
        given("gs-550", motorcycle(), null, "/api/images/motorcycles/a.webp");
        store.deleteFailure = new IllegalStateException("Database down");
        assertThatThrownBy(() -> service.deleteMotorcycle(GS)).hasMessage("Database down");
        assertThat(files.deleted).isEmpty();
    }

    @Test
    void aFileThatCannotBeDeletedDoesNotStopTheOthers() {
        given("gs-550", motorcycle(), null, "/api/images/motorcycles/broken.webp", "/api/images/motorcycles/a.webp");
        service.deleteMotorcycle(GS);
        assertThat(files.deleted).containsExactly("a.webp");
    }

    @Test
    void deletingAnUnknownMotorcycleFails() {
        assertThatThrownBy(() -> service.deleteMotorcycle(GS)).isInstanceOf(MotorcycleNotFoundException.class);
    }

    @Test
    void savesAnOrderWithEveryMotorcycle() {
        givenThree();
        service.changeOrder(List.of("bike-c", "bike-a", "bike-b"));
        assertThat(store.savedOrder).extracting(Slug::value).containsExactly("bike-c", "bike-a", "bike-b");
    }

    /** Missing, unknown, twice, twice instead of another, not a slug at all, and empty. */
    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"bike-a,bike-b", "bike-a,bike-b,bike-c,bike-d", "bike-a,bike-b,bike-c,bike-a",
            "bike-a,bike-b,bike-b", "bike-a,bike-b,Not A Slug", ""})
    void rejectsAnOrderThatIsNotEveryMotorcycleOnce(String slugs) {
        givenThree();
        List<String> order = slugs == null ? null : slugs.isEmpty() ? List.of() : List.of(slugs.split(","));

        assertThatThrownBy(() -> service.changeOrder(order)).isInstanceOfSatisfying(DomainValidationException.class,
                e -> assertThat(e.getField()).isEqualTo("slugs"));
        assertThat(store.savedOrder).isNull();
    }

    @Test
    void savesTheWholeFloor() {
        givenThree();
        service.changeSpots(Map.of(GarageSpot.LEFT_1, "bike-b", GarageSpot.LIFT, "bike-a"));
        assertThat(store.savedSpots).containsOnly(Map.entry(GarageSpot.LEFT_1, Slug.of("bike-b")),
                Map.entry(GarageSpot.LIFT, Slug.of("bike-a")));
    }

    @Test
    void anEmptyFloorIsAllowed() {
        givenThree();
        service.changeSpots(Map.of());
        assertThat(store.savedSpots).isEmpty();
    }

    @Test
    void rejectsAFloorWithAnUnknownMotorcycle() {
        givenThree();
        assertFloorIsRejected(Map.of(GarageSpot.LEFT_1, "bike-a", GarageSpot.LEFT_2, "bike-d"));
    }

    @Test
    void rejectsAFloorWithTheSameMotorcycleTwice() {
        givenThree();
        assertFloorIsRejected(Map.of(GarageSpot.LEFT_1, "bike-a", GarageSpot.LEFT_2, "bike-a"));
    }

    @Test
    void rejectsAFloorWithASoldMotorcycle() {
        givenThree();
        store.insert(motorcycle().sold(2020).withSlug("sold-bike"));
        assertFloorIsRejected(Map.of(GarageSpot.LEFT_1, "sold-bike"));
    }

    @Test
    void rejectsASpotWithNothingOnIt() {
        givenThree();
        assertFloorIsRejected(Collections.singletonMap(GarageSpot.LEFT_1, null));
    }

    private void assertFloorIsRejected(Map<GarageSpot, String> spots) {
        assertThatThrownBy(() -> service.changeSpots(spots)).isInstanceOfSatisfying(DomainValidationException.class,
                e -> assertThat(e.getField()).isEqualTo("spots"));
        assertThat(store.savedSpots).isNull();
    }
}
