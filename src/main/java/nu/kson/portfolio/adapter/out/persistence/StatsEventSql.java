package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.domain.stats.StatsEvent;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.sql.Timestamp;

/** SQL shared by the statistics, the visitor counter and the tracked links. */
final class StatsEventSql {

    /**
     * "on conflict do nothing" without a target: V11 has two partial unique indexes, VISIT once per IP and day,
     * everything else once per tab session and day, and either one makes a repeat a no-op.
     */
    static final String INSERT = """
            insert into stats_event (type, target, visitor_hash, os, browser, device, day, created_at, referrer,
                                     campaign, country, region, city, session_id)
            values (:type, :target, :hash, :os, :browser, :device, :day, :at, :referrer,
                    :campaign, :country, :region, :city, :session)
            on conflict do nothing""";

    /**
     * The clicks made after a tracked link was opened, in the same tab session and day. Rows without a session
     * (from before V11, or a browser without sessionStorage) fall back to the same IP and day.
     * Takes :from and :to.
     */
    static final String LINK_CLICKS = """
            select o.campaign, c.target as label, count(distinct c.id) as total
            from stats_event o
            join stats_event c on c.type = 'CLICK' and c.visitor_hash = o.visitor_hash and c.day = o.day
                               and c.session_id is not distinct from o.session_id and c.created_at >= o.created_at
            where o.type = 'LINK_OPEN' and o.day between :from and :to
            group by o.campaign, c.target order by total desc, label""";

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
                .param("referrer", event.referrer())
                .param("campaign", event.campaign())
                .param("country", event.location().country())
                .param("region", event.location().region())
                .param("city", event.location().city())
                .param("session", event.sessionId());
    }
}
