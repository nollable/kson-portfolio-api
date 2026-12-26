package nu.kson.portfolio.domain.site;

import java.time.LocalDate;

/**
 * What the owner is doing right now, optionally until a date and with what applies after it.
 * The frontend changes to {@code then} the day after {@code until}, in Swedish time (situation.ts).
 *
 * @param until  the last day {@code type} applies, {@code null} for no end
 * @param custom the text for {@link SituationType#CUSTOM}. Dropped when that is not chosen, because the settings are
 *               public and a text that is no longer used must not be readable there, not even in an old version
 */
public record Situation(SituationType type, LocalDate until, SituationType then, Translated custom) {

    public Situation {
        type = type == null ? SituationType.JOB_SEEKING : type;
        custom = usesCustom(type, until, then) ? custom : null;
    }

    /** What applies on a day: after {@code until} it is {@code then}, and what has passed is gone. */
    public Situation on(LocalDate day) {
        return until != null && day.isAfter(until) ? new Situation(then, null, null, custom) : this;
    }

    /** Whether the custom text is shown, now or after the end date. */
    public boolean usesCustom() {
        return usesCustom(type, until, then);
    }

    private static boolean usesCustom(SituationType type, LocalDate until, SituationType then) {
        return type == SituationType.CUSTOM || (until != null && then == SituationType.CUSTOM);
    }
}
