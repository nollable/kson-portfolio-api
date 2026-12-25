package nu.kson.portfolio.adapter.in.web;

import java.time.Instant;

/**
 * @param available   there is a CV in some language
 * @param updatedAt   the Swedish CV, null when there is none
 * @param updatedAtEn the English CV, null when there is none
 */
public record CvStatusResponse(boolean available, Instant updatedAt, Instant updatedAtEn) {

    static CvStatusResponse of(Instant updatedAt, Instant updatedAtEn) {
        return new CvStatusResponse(updatedAt != null || updatedAtEn != null, updatedAt, updatedAtEn);
    }
}
