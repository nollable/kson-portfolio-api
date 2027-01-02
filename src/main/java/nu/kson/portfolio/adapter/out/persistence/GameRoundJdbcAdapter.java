package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.application.stats.IdentifiedVisitor;
import nu.kson.portfolio.application.stats.port.out.GameRoundStore;
import nu.kson.portfolio.domain.stats.Game;
import nu.kson.portfolio.domain.stats.GameRound;
import nu.kson.portfolio.domain.stats.GameStats;
import nu.kson.portfolio.domain.stats.GameTotals;
import nu.kson.portfolio.domain.stats.LabelCount;
import nu.kson.portfolio.domain.stats.Location;
import nu.kson.portfolio.domain.stats.PlayedRound;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** Table {@code game_round} from Flyway V34. */
@Component
public class GameRoundJdbcAdapter implements GameRoundStore {

    private final JdbcClient jdbc;

    public GameRoundJdbcAdapter(DataSource dataSource) {
        this.jdbc = JdbcClient.create(dataSource);
    }

    @Override
    public void save(GameRound round, IdentifiedVisitor visitor, int maxPerDay) {
        int updated = jdbc.sql("""
                        update game_round set seconds = greatest(seconds, :seconds), finished = finished or :finished
                        where id = :id""")
                .param("id", round.id()).param("seconds", round.seconds()).param("finished", round.finished())
                .update();
        if (updated > 0) {
            return;
        }
        // The start and the end of a very short round can arrive at the same time, so the insert may still collide.
        jdbc.sql("""
                        insert into game_round (id, game, track, bike, seconds, finished, visitor_hash, session_id, device,
                                                country, city, day, started_at)
                        select :id, :game, :track, :bike, :seconds, :finished, :hash, :session, :device,
                               :country, :city, :day, :at
                        where (select count(*) from game_round where visitor_hash = :hash and day = :day) < :max
                        on conflict (id) do update set seconds = greatest(game_round.seconds, excluded.seconds),
                                                       finished = game_round.finished or excluded.finished""")
                .param("id", round.id()).param("game", round.game().name())
                .param("track", round.track()).param("bike", round.bike())
                .param("seconds", round.seconds()).param("finished", round.finished())
                .param("hash", visitor.hash()).param("session", visitor.session())
                .param("device", visitor.client().device())
                .param("country", visitor.location().country()).param("city", visitor.location().city())
                .param("day", visitor.day()).param("at", Timestamp.from(visitor.at()))
                .param("max", maxPerDay)
                .update();
    }

    @Override
    public GameStats summarize(LocalDate from, LocalDate to, int recent) {
        List<GameTotals> games = jdbc.sql("""
                        select game, count(distinct coalesce(session_id, visitor_hash) || day::text) as players,
                               count(*) as rounds, count(*) filter (where finished) as finished, sum(seconds) as seconds
                        from game_round where day between :from and :to
                        group by game order by rounds desc, game""")
                .param("from", from).param("to", to)
                .query((rs, n) -> new GameTotals(Game.valueOf(rs.getString("game")), rs.getLong("players"),
                        rs.getLong("rounds"), rs.getLong("finished"), rs.getLong("seconds")))
                .list();
        List<PlayedRound> latest = jdbc.sql("""
                        select id, game, track, bike, seconds, finished, device, country, city, started_at
                        from game_round where day between :from and :to
                        order by started_at desc limit :limit""")
                .param("from", from).param("to", to).param("limit", recent)
                .query((rs, n) -> new PlayedRound(new GameRound(rs.getObject("id", UUID.class),
                        Game.valueOf(rs.getString("game")), rs.getString("track"), rs.getString("bike"),
                        rs.getInt("seconds"), rs.getBoolean("finished")), rs.getTimestamp("started_at").toInstant(),
                        new Location(rs.getString("country"), null, rs.getString("city")), rs.getString("device")))
                .list();
        return new GameStats(games, kRace("track", from, to), kRace("bike", from, to), latest);
    }

    /** column is one of the fixed names above, never user input. */
    private List<LabelCount> kRace(String column, LocalDate from, LocalDate to) {
        return jdbc.sql("select " + column + " as label, count(*) as total from game_round "
                        + "where game = :game and " + column + " is not null and day between :from and :to "
                        + "group by label order by total desc, label limit 30")
                .param("game", Game.K_RACE.name()).param("from", from).param("to", to)
                .query((rs, n) -> new LabelCount(rs.getString("label"), rs.getLong("total")))
                .list();
    }
}
