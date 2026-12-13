package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.domain.stats.StatsEvent;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.sql.Timestamp;

/** The insert shared by the click statistics and the visitor counter. */
final class StatsEventSql {

    static final String INSERT = """
            insert into stats_event (type, target, visitor_hash, os, browser, device, day, created_at, referrer,
                                     campaign, country, region, city)
            values (:type, :target, :hash, :os, :browser, :device, :day, :at, :referrer,
                    :campaign, :country, :region, :city)
            on conflict on constraint stats_event_once_per_day do nothing""";

    /**
     * Someone who already visited today and then opens a tracked link: the visit is not stored again,
     * so the code is put on the stored one, unless it already has one.
     */
    static final String ATTACH_CAMPAIGN = """
            update stats_event set campaign = :campaign
            where type = :type and target = :target and visitor_hash = :hash and day = :day and campaign is null""";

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
                .param("city", event.location().city());
    }

    static void attachCampaign(JdbcClient jdbc, StatsEvent event) {
        if (event.campaign() == null) {
            return;
        }
        jdbc.sql(ATTACH_CAMPAIGN)
                .param("campaign", event.campaign())
                .param("type", event.type().name())
                .param("target", event.target().value())
                .param("hash", event.visitorHash())
                .param("day", event.day())
                .update();
    }
}
