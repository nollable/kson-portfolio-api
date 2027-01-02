package nu.kson.portfolio.application.stats;

import nu.kson.portfolio.application.stats.port.in.GameStatsQueryUseCase;
import nu.kson.portfolio.application.stats.port.in.RecordGameRoundUseCase;
import nu.kson.portfolio.application.stats.port.out.GameRoundStore;
import nu.kson.portfolio.domain.stats.ClientRequest;
import nu.kson.portfolio.domain.stats.GameRound;
import nu.kson.portfolio.domain.stats.GameStats;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;

/** Who plays the games on the site, and how much. */
public class GameStatsService implements RecordGameRoundUseCase, GameStatsQueryUseCase {

    /** More than anyone plays in a day, but it stops a script from filling the table. */
    static final int MAX_ROUNDS_PER_DAY = 500;
    static final int RECENT = 30;

    private final VisitorIdentifier identifier;
    private final GameRoundStore rounds;
    private final Clock clock;
    private final ZoneId zone;
    private final int maxDays;

    public GameStatsService(VisitorIdentifier identifier, GameRoundStore rounds, Clock clock, ZoneId zone, int maxDays) {
        this.identifier = identifier;
        this.rounds = rounds;
        this.clock = clock;
        this.zone = zone;
        this.maxDays = Math.max(1, maxDays);
    }

    @Override
    public void record(GameRound round, ClientRequest request) {
        identifier.identify(request).ifPresent(visitor -> rounds.save(round, visitor, MAX_ROUNDS_PER_DAY));
    }

    @Override
    public GameStats games(int days) {
        LocalDate to = LocalDate.ofInstant(clock.instant(), zone);
        return rounds.summarize(to.minusDays(Math.clamp(days, 1, maxDays) - 1L), to, RECENT);
    }
}
