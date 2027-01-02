package nu.kson.portfolio.application.stats.port.in;

import nu.kson.portfolio.domain.stats.GameStats;

public interface GameStatsQueryUseCase {

    /** How the games were played the last days, today included. */
    GameStats games(int days);
}
