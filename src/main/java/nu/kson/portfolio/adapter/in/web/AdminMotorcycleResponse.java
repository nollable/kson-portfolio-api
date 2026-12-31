package nu.kson.portfolio.adapter.in.web;

import java.time.Instant;
import java.util.List;

/** AdminMotorcycle in frontend/src/api/types.ts: the fields of MotorcycleDetail first, then what only the admin sees. */
public record AdminMotorcycleResponse(String slug, String name, Integer modelYear, String summary, String summaryEn,
                                      String status, Integer acquiredYear, Integer soldYear, String garageSpot,
                                      String engineSound, EngineRecordingResponse engineRecording,
                                      String fallbackShape, SpriteResponse sprite,
                                      String description, String descriptionEn, boolean fuseBox,
                                      List<SpecRowResponse> specs, List<MotorcycleImageResponse> images,
                                      List<LogEntryResponse> log,
                                      boolean hidden, int sortOrder, long version, Instant createdAt, Instant updatedAt) {
}
