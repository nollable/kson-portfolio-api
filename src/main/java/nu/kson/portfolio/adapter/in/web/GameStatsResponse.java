package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.stats.GameStats;
import nu.kson.portfolio.domain.stats.LabelCount;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * @param games  the games that were played, most rounds first
 * @param tracks rounds per track in K-race
 * @param bikes  rounds per bike in K-race
 * @param recent the latest rounds, newest first
 */
public record GameStatsResponse(List<Totals> games, List<Count> tracks, List<Count> bikes, List<Round> recent) {

    public record Totals(String game, long players, long rounds, long finished, long seconds) {
    }

    public record Count(String label, long count) {
    }

    public record Round(UUID id, String game, String track, String bike, int seconds, boolean finished, Instant startedAt,
                        String country, String city, String device) {
    }

    static GameStatsResponse of(GameStats stats) {
        return new GameStatsResponse(
                stats.games().stream().map(g -> new Totals(g.game().id(), g.players(), g.rounds(), g.finished(), g.seconds())).toList(),
                counts(stats.tracks()), counts(stats.bikes()),
                stats.recent().stream().map(p -> new Round(p.round().id(), p.round().game().id(), p.round().track(),
                        p.round().bike(), p.round().seconds(), p.round().finished(), p.startedAt(),
                        p.location().country(), p.location().city(), p.device())).toList());
    }

    private static List<Count> counts(List<LabelCount> labels) {
        return labels.stream().map(l -> new Count(l.label(), l.count())).toList();
    }
}
