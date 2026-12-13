package nu.kson.portfolio.domain.stats;

import nu.kson.portfolio.domain.DomainValidationException;

import java.util.Locale;

public enum EventType {
    /** A page load, counted at most once per visitor and day. */
    VISIT,
    /** A click on a tracked button or link. */
    CLICK,
    /** A page that was opened, e.g. page:projects:kson-rental. */
    PAGEVIEW,
    /** A part of the start page that was scrolled into view, e.g. section:kontakt. */
    SECTION,
    /** A tracked link that was opened (kson.nu/?r=volvo), every time, with the code in campaign. */
    LINK_OPEN;

    /**
     * The types the browser may send to /api/events. VISIT and LINK_OPEN are not among them: they come from
     * /api/visitors.
     * Null or blank means CLICK, as before types existed.
     */
    public static EventType fromClient(String value) {
        if (value == null || value.isBlank()) {
            return CLICK;
        }
        EventType type;
        try {
            type = valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            type = VISIT;
        }
        if (type == VISIT || type == LINK_OPEN) {
            throw new DomainValidationException("type", "Type must be click, pageview or section");
        }
        return type;
    }
}
