package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.domain.stats.StatsEvent;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.sql.Timestamp;

/** The insert shared by the click statistics and the visitor counter. */
final class StatsEventSql {

    static final String INSERT = """
            insert into stats_event (type, target, visitor_hash, os, browser, device, day, created_at, referrer)
            values (:type, :target, :hash, :os, :browser, :device, :day, :at, :referrer)
            on conflict on constraint stats_event_once_per_day do nothing""";

    private StatsEventSql() {
    }

    static JdbcClient.StatementSpec bind(JdbcClient.StatementSpec spec, StatsEvent event) {
        return spec.param("type", event.type().name())
                .param("target", event.target().value())
                .param("hash", event.visitorHash())
                .param("os", event.client().os())
                .param("browser", event.client().browser())
                .param("device", event.client().device())
                .param("day", event.day())
                .param("at", Timestamp.from(event.at()))
                .param("referrer", event.referrer());
    }
}
