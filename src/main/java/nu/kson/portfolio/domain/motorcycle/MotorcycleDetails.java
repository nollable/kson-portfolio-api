package nu.kson.portfolio.domain.motorcycle;

import nu.kson.portfolio.domain.DomainValidationException;

import java.util.List;
import java.util.UUID;

/**
 * Everything about a motorcycle that is edited in the admin form. Empty English texts mean that the Swedish ones are shown.
 *
 * @param name        without the model year
 * @param soldYear    only for a sold motorcycle, and may be unknown
 * @param garageSpot  its place on the garage floor, or null without one. Dropped when it is sold, so that the place is free
 * @param engineSound the simple sound, or NONE
 * @param engineRecordingId the {@link EngineRecording} that is heard instead of {@code engineSound}, or null
 * @param fuseBox     the fuse game is shown on its page
 */
public record MotorcycleDetails(
        String name,
        Integer modelYear,
        String summary,
        String summaryEn,
        String description,
        String descriptionEn,
        MotorcycleStatus status,
        boolean hidden,
        Integer acquiredYear,
        Integer soldYear,
        GarageSpot garageSpot,
        EngineSound engineSound,
        UUID engineRecordingId,
        boolean fuseBox,
        List<SpecRow> specs,
        FallbackShape fallbackShape,
        int sortOrder
) {
    static final int FIRST_MODEL_YEAR = 1900;
    static final int MAX_SPECS = 12;

    public MotorcycleDetails {
        name = MotorcycleText.required("name", name, 100);
        // The upper limit moves with the calendar, so it is checked in Motorcycle when something is saved.
        if (modelYear != null && modelYear < FIRST_MODEL_YEAR) {
            throw new DomainValidationException("modelYear", "Model year must not be before " + FIRST_MODEL_YEAR);
        }
        summary = MotorcycleText.required("summary", summary, 300);
        summaryEn = MotorcycleText.optional("summaryEn", summaryEn, 300);
        description = MotorcycleText.optional("description", description, MotorcycleText.MAX_LONG_TEXT);
        descriptionEn = MotorcycleText.optional("descriptionEn", descriptionEn, MotorcycleText.MAX_LONG_TEXT);
        MotorcycleText.notNull("status", status);
        if (soldYear != null && status != MotorcycleStatus.SOLD) {
            throw new DomainValidationException("soldYear", "Only a sold motorcycle can have a year of sale");
        }
        if (soldYear != null && acquiredYear != null && soldYear < acquiredYear) {
            throw new DomainValidationException("soldYear", "Year of sale must not be before the year it was acquired");
        }
        garageSpot = status == MotorcycleStatus.SOLD ? null : garageSpot;
        MotorcycleText.notNull("engineSound", engineSound);
        specs = specs == null ? List.of() : List.copyOf(specs);
        if (specs.size() > MAX_SPECS) {
            throw new DomainValidationException("specs", "There must not be more than " + MAX_SPECS + " specifications");
        }
        MotorcycleText.notNull("fallbackShape", fallbackShape);
        if (sortOrder < 0) {
            throw new DomainValidationException("sortOrder", "Sort order must not be negative");
        }
    }
}
