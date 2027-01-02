package nu.kson.portfolio.domain.stats;

/**
 * How much one game was played.
 *
 * @param players  counted once per tab session and day, like the clickers
 * @param rounds   started rounds
 * @param finished rounds played to the end
 * @param seconds  time played in all rounds
 */
public record GameTotals(Game game, long players, long rounds, long finished, long seconds) {
}
