package nu.kson.portfolio.domain.stats;

import nu.kson.portfolio.domain.DomainValidationException;

import java.util.UUID;
import java.util.regex.Pattern;

/**
 * One round of a game, as the browser reports it.
 *
 * @param id       made by the browser, the same when the round starts and when it ends
 * @param track    null in games without tracks
 * @param bike     null in games without a choice of bike
 * @param seconds  time played so far, without pauses
 * @param finished true when it was played to the end: over the finish line, or game over in games that only end that way
 */
public record GameRound(UUID id, Game game, String track, String bike, int seconds, boolean finished) {

    /** A longer round is stored as this long. */
    public static final int MAX_SECONDS = 3600;

    private static final int MAX_LENGTH = 80;
    private static final Pattern SLUG = Pattern.compile("^[a-z0-9]+(-[a-z0-9]+)*$");

    public GameRound {
        if (id == null) {
            throw new DomainValidationException("round", "Round must be a UUID");
        }
        if (game == null) {
            throw new DomainValidationException("game", "Unknown game");
        }
        requireSlug("track", track);
        requireSlug("bike", bike);
        seconds = Math.clamp(seconds, 0, MAX_SECONDS);
    }

    private static void requireSlug(String field, String value) {
        if (value != null && (value.length() > MAX_LENGTH || !SLUG.matcher(value).matches())) {
            throw new DomainValidationException(field, "Must be at most " + MAX_LENGTH
                    + " lowercase letters, digits and hyphens");
        }
    }
}
