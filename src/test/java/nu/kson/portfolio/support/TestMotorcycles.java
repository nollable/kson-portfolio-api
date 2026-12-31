package nu.kson.portfolio.support;

import nu.kson.portfolio.domain.motorcycle.EngineSound;
import nu.kson.portfolio.domain.motorcycle.FallbackShape;
import nu.kson.portfolio.domain.motorcycle.GarageSpot;
import nu.kson.portfolio.domain.motorcycle.Motorcycle;
import nu.kson.portfolio.domain.motorcycle.MotorcycleDetails;
import nu.kson.portfolio.domain.motorcycle.MotorcycleImage;
import nu.kson.portfolio.domain.motorcycle.MotorcycleStatus;
import nu.kson.portfolio.domain.motorcycle.SpecRow;
import nu.kson.portfolio.domain.project.Slug;

import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

/** A valid motorcycle to start from. Change what the test is about and leave the rest. */
public final class TestMotorcycles {

    public static final Instant NOW = Instant.parse("2026-01-01T10:00:00Z");

    public String name = "Suzuki GS 550";
    public Integer modelYear = 1978;
    public String summary = "Café racer";
    public String summaryEn = "";
    public String description = "";
    public String descriptionEn = "";
    public MotorcycleStatus status = MotorcycleStatus.RIDING;
    public boolean hidden;
    public Integer acquiredYear;
    public Integer soldYear;
    public GarageSpot garageSpot;
    public EngineSound engineSound = EngineSound.NONE;
    public List<SpecRow> specs = List.of();
    public FallbackShape fallbackShape = FallbackShape.NAKED;
    public int sortOrder;

    public static TestMotorcycles motorcycle() {
        return new TestMotorcycles();
    }

    public TestMotorcycles hidden() {
        hidden = true;
        return this;
    }

    public TestMotorcycles sold(Integer year) {
        status = MotorcycleStatus.SOLD;
        soldYear = year;
        return this;
    }

    public TestMotorcycles spot(GarageSpot spot) {
        garageSpot = spot;
        return this;
    }

    public TestMotorcycles sortOrder(int order) {
        sortOrder = order;
        return this;
    }

    public MotorcycleDetails details() {
        return new MotorcycleDetails(name, modelYear, summary, summaryEn, description, descriptionEn, status, hidden,
                acquiredYear, soldYear, garageSpot, engineSound, null, false, specs, fallbackShape, sortOrder);
    }

    public Motorcycle withSlug(String slug) {
        return Motorcycle.create(UUID.randomUUID(), Slug.of(slug), details(), NOW);
    }

    public static List<SpecRow> specs(int count) {
        return Collections.nCopies(count, new SpecRow("Motor", "Engine", "549 cc", ""));
    }

    public static MotorcycleImage image() {
        return new MotorcycleImage(UUID.randomUUID(), "/api/images/motorcycles/a.webp", 2000, 1500, "", "", false);
    }
}
