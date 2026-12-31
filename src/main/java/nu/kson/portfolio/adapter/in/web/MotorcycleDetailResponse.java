package nu.kson.portfolio.adapter.in.web;

import java.util.List;

/** MotorcycleDetail in frontend/src/api/types.ts: the fields of the card first, then the rest of the page. */
public record MotorcycleDetailResponse(String slug, String name, Integer modelYear, String summary, String summaryEn,
                                       String status, Integer acquiredYear, Integer soldYear, String garageSpot,
                                       String engineSound, EngineRecordingResponse engineRecording,
                                       String fallbackShape, SpriteResponse sprite,
                                       String description, String descriptionEn, boolean fuseBox,
                                       List<SpecRowResponse> specs, List<MotorcycleImageResponse> images,
                                       List<LogEntryResponse> log) {
}
