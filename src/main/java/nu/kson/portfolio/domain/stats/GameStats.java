package nu.kson.portfolio.domain.stats;

import java.util.List;

/**
 * How the games were played in a period.
 *
 * @param games  the games that were played, most rounds first
 * @param tracks rounds per track in K-race, most first
 * @param bikes  rounds per bike in K-race, most first
 * @param recent the latest rounds, newest first
 */
public record GameStats(List<GameTotals> games, List<LabelCount> tracks, List<LabelCount> bikes, List<PlayedRound> recent) {

    public GameStats {
        games = List.copyOf(games);
        tracks = List.copyOf(tracks);
        bikes = List.copyOf(bikes);
        recent = List.copyOf(recent);
    }
}
