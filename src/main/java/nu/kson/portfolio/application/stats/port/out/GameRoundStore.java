package nu.kson.portfolio.application.stats.port.out;

import nu.kson.portfolio.application.stats.IdentifiedVisitor;
import nu.kson.portfolio.domain.stats.GameRound;
import nu.kson.portfolio.domain.stats.GameStats;

import java.time.LocalDate;

public interface GameRoundStore {

    /**
     * Stores the round, or updates the time and the end of one that is already stored. Reports can arrive in any
     * order, so a round never gets shorter and never goes back to unfinished.
     *
     * @param maxPerDay a visitor with this many rounds today gets no new ones
     */
    void save(GameRound round, IdentifiedVisitor visitor, int maxPerDay);

    /** For from to to inclusive, with at most this many recent rounds. */
    GameStats summarize(LocalDate from, LocalDate to, int recent);
}
