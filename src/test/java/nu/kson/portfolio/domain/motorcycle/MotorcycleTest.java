package nu.kson.portfolio.domain.motorcycle;

import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.project.Slug;
import nu.kson.portfolio.support.TestMotorcycles;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.UUID;
import java.util.stream.Stream;

import static nu.kson.portfolio.support.TestMotorcycles.NOW;
import static nu.kson.portfolio.support.TestMotorcycles.motorcycle;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MotorcycleTest {

    private static MotorcycleDetails modelYear(int year) {
        TestMotorcycles m = motorcycle();
        m.modelYear = year;
        return m.details();
    }

    @Test
    void acceptsNextYearsModel() {
        Motorcycle created = Motorcycle.create(UUID.randomUUID(), Slug.of("new-bike"), modelYear(2027), NOW);
        assertThat(created.details().modelYear()).isEqualTo(2027);
    }

    @Test
    void rejectsModelYearAfterNextYearWhenCreated() {
        assertThatThrownBy(() -> Motorcycle.create(UUID.randomUUID(), Slug.of("new-bike"), modelYear(2028), NOW))
                .isInstanceOf(DomainValidationException.class).extracting("field").isEqualTo("modelYear");
    }

    @Test
    void rejectsModelYearAfterNextYearWhenUpdated() {
        Motorcycle existing = motorcycle().withSlug("gs-550");
        assertThatThrownBy(() -> existing.update(modelYear(2028), NOW))
                .isInstanceOf(DomainValidationException.class).extracting("field").isEqualTo("modelYear");
    }

    @Test
    void updateKeepsIdSlugAndCreatedAt() {
        Motorcycle existing = motorcycle().withSlug("gs-550");
        Instant later = Instant.parse("2026-02-01T10:00:00Z");

        Motorcycle updated = existing.update(motorcycle().sold(2026).details(), later);

        assertThat(updated.id()).isEqualTo(existing.id());
        assertThat(updated.slug()).isEqualTo(existing.slug());
        assertThat(updated.createdAt()).isEqualTo(NOW);
        assertThat(updated.updatedAt()).isEqualTo(later);
        assertThat(updated.isSold()).isTrue();
    }

    @Test
    void rejectsSlugWithUppercase() {
        assertThatThrownBy(() -> motorcycle().withSlug("GS-550"))
                .isInstanceOf(DomainValidationException.class).extracting("field").isEqualTo("slug");
    }

    @Test
    void displayOrderIsTheGarageThenLatestSoldThenUnknownYear() {
        assertThat(Stream.of(
                        motorcycle().sold(null).sortOrder(0).withSlug("sold-unknown"),
                        motorcycle().sold(2015).sortOrder(1).withSlug("sold-2015"),
                        motorcycle().sold(2019).sortOrder(9).withSlug("sold-2019"),
                        motorcycle().sortOrder(5).withSlug("garage-second"),
                        motorcycle().sortOrder(2).withSlug("garage-first"))
                .sorted(Motorcycle.DISPLAY_ORDER).map(m -> m.slug().value()))
                .containsExactly("garage-first", "garage-second", "sold-2019", "sold-2015", "sold-unknown");
    }
}
