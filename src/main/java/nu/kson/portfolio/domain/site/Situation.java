package nu.kson.portfolio.domain.site;

import java.time.LocalDate;

/**
 * What the owner is doing right now, optionally until a date and with what applies after it.
 * The frontend changes to {@code then} the day after {@code until}, in Swedish time (situation.ts).
 *
 * @param until  the last day {@code type} applies, {@code null} for no end
 * @param custom the text for {@link SituationType#CUSTOM}
 */
public record Situation(SituationType type, LocalDate until, SituationType then, Translated custom) {

    public Situation {
        type = type == null ? SituationType.JOB_SEEKING : type;
    }
}
