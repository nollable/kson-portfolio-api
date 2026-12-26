package nu.kson.portfolio.domain.site;

import java.time.LocalDate;

/**
 * What the owner is doing right now, optionally until a date and with what applies after it.
 * The frontend changes to {@code then} the day after {@code until}, in Swedish time (situation.ts).
 *
 * @param until  the last day {@code type} applies, {@code null} for no end
 * @param then   what applies after {@code until}. Dropped without an end date, because then it never applies
 * @param custom the text for {@link SituationType#CUSTOM}. Dropped when that is not chosen, because the settings are
 *               public and a text that is no longer used must not be readable there, not even in an old version
 */
public record Situation(SituationType type, LocalDate until, SituationType then, Translated custom) {

    public Situation {
        type = type == null ? SituationType.JOB_SEEKING : type;
        then = until == null ? null : then;
        custom = type == SituationType.CUSTOM || then == SituationType.CUSTOM ? custom : null;
    }

    /** What applies on a day: after {@code until} it is {@code then}, and what has passed is gone. */
    public Situation on(LocalDate day) {
        return until != null && day.isAfter(until) ? new Situation(then, null, null, custom) : this;
    }

    /** Whether a situation is chosen, now or after the end date. Without a choice for after it, the standard one applies. */
    public boolean chooses(SituationType other) {
        SituationType after = then == null ? SituationType.JOB_SEEKING : then;
        return type == other || (until != null && after == other);
    }
}
