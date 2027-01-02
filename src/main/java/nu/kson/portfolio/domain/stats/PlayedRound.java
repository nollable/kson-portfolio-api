package nu.kson.portfolio.domain.stats;

import java.time.Instant;

/** A stored round with when and where it was played. */
public record PlayedRound(GameRound round, Instant startedAt, Location location, String device) {
}
