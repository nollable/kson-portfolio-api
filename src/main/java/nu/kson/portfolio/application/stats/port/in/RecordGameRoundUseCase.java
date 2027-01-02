package nu.kson.portfolio.application.stats.port.in;

import nu.kson.portfolio.domain.stats.ClientRequest;
import nu.kson.portfolio.domain.stats.GameRound;

public interface RecordGameRoundUseCase {

    /** Stores a round that started, or updates it when it goes on or ends. Bots and the site owner are ignored. */
    void record(GameRound round, ClientRequest request);
}
