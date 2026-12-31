package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.motorcycle.EngineSound;
import nu.kson.portfolio.domain.motorcycle.FallbackShape;
import nu.kson.portfolio.domain.motorcycle.GarageSpot;
import nu.kson.portfolio.domain.motorcycle.MotorcycleStatus;

import java.util.List;
import java.util.UUID;

/**
 * What the form saves. The order, the photos, the sprite and the log have addresses of their own.
 *
 * @param slug    required for POST, ignored for PUT since it never changes
 * @param garageSpot null for a motorcycle without a place on the floor
 * @param engineRecordingId null for the simple sound in {@code engineSound}
 * @param version the version the client read. Required for PUT, ignored for POST
 */
public record AdminMotorcycleRequest(String slug, String name, Integer modelYear, String summary, String summaryEn,
                                     String description, String descriptionEn, MotorcycleStatus status, Boolean hidden,
                                     Integer acquiredYear, Integer soldYear, GarageSpot garageSpot,
                                     EngineSound engineSound, UUID engineRecordingId, Boolean fuseBox,
                                     List<SpecRowRequest> specs, FallbackShape fallbackShape, Long version) {
}
