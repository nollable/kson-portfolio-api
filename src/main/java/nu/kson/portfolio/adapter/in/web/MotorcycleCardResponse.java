package nu.kson.portfolio.adapter.in.web;

/** MotorcycleCard in frontend/src/api/types.ts. */
public record MotorcycleCardResponse(String slug, String name, Integer modelYear, String summary, String summaryEn,
                                     String status, Integer acquiredYear, Integer soldYear, String garageSpot,
                                     String engineSound, EngineRecordingResponse engineRecording,
                                     String fallbackShape, SpriteResponse sprite) {
}
