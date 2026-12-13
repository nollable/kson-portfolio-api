package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.application.stats.port.out.TrackedLinkStore;
import nu.kson.portfolio.domain.stats.DayVisits;
import nu.kson.portfolio.domain.stats.LabelCount;
import nu.kson.portfolio.domain.stats.TrackedLink;
import nu.kson.portfolio.domain.stats.TrackedLinkStats;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import javax.sql.DataSource;
import java.sql.Array;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** Table {@code tracked_link} from Flyway V10, with the visits in {@code stats_event}. */
@Component
public class TrackedLinkJdbcAdapter implements TrackedLinkStore {

    private static final String COLUMNS = "code, company, role, sent_on, created_at";

    private final JdbcClient jdbc;

    public TrackedLinkJdbcAdapter(DataSource dataSource) {
        this.jdbc = JdbcClient.create(dataSource);
    }

    @Override
    public List<TrackedLinkStats> listWithStats() {
        Map<String, List<LabelCount>> clicks = new HashMap<>();
        jdbc.sql("""
                        select v.campaign, c.target as label, count(*) as total
                        from stats_event v
                        join stats_event c on c.visitor_hash = v.visitor_hash and c.day = v.day and c.type = 'CLICK'
                        where v.type = 'VISIT' and v.campaign is not null
                        group by v.campaign, c.target order by total desc, label""")
                .query((rs, n) -> Map.entry(rs.getString("campaign"),
                        new LabelCount(rs.getString("label"), rs.getLong("total"))))
                .list()
                .forEach(e -> clicks.computeIfAbsent(e.getKey(), k -> new ArrayList<>()).add(e.getValue()));
        Map<String, List<DayVisits>> days = new HashMap<>();
        jdbc.sql("""
                        select campaign, day, count(*) as visits from stats_event
                        where type = 'VISIT' and campaign is not null
                        group by campaign, day order by campaign, day""")
                .query((rs, n) -> Map.entry(rs.getString("campaign"),
                        new DayVisits(rs.getObject("day", LocalDate.class), rs.getLong("visits"))))
                .list()
                .forEach(e -> days.computeIfAbsent(e.getKey(), k -> new ArrayList<>()).add(e.getValue()));
        return jdbc.sql("""
                        select l.code, l.company, l.role, l.sent_on, l.created_at,
                               count(v.visitor_hash) as visits, max(v.created_at) as last_visit,
                               coalesce(array_agg(distinct coalesce(v.city, v.country))
                                            filter (where coalesce(v.city, v.country) is not null),
                                        array[]::varchar[]) as places
                        from tracked_link l
                        left join stats_event v on v.campaign = l.code and v.type = 'VISIT'
                        group by l.code
                        order by greatest(max(v.created_at), l.created_at) desc, l.code""")
                .query((rs, n) -> new TrackedLinkStats(link(rs), rs.getLong("visits"), instant(rs, "last_visit"),
                        strings(rs.getArray("places")), clicks.getOrDefault(rs.getString("code"), List.of()),
                        days.getOrDefault(rs.getString("code"), List.of())))
                .list();
    }

    @Override
    public void save(TrackedLink link) {
        jdbc.sql("""
                        insert into tracked_link (code, company, role, sent_on, created_at)
                        values (:code, :company, :role, :sentOn, :createdAt)
                        on conflict (code) do update
                        set company = excluded.company, role = excluded.role, sent_on = excluded.sent_on""")
                .param("code", link.code())
                .param("company", link.company())
                .param("role", link.role())
                .param("sentOn", link.sentOn())
                .param("createdAt", Timestamp.from(link.createdAt()))
                .update();
    }

    @Override
    @Transactional
    public void delete(String code) {
        jdbc.sql("delete from tracked_link where code = :code").param("code", code).update();
        jdbc.sql("update stats_event set campaign = null where campaign = :code").param("code", code).update();
    }

    @Override
    public Optional<TrackedLink> markOpened(String code, LocalDate day, Instant at) {
        return jdbc.sql("""
                        insert into tracked_link (code, created_at, notified_on) values (:code, :at, :day)
                        on conflict (code) do update set notified_on = excluded.notified_on
                        where tracked_link.notified_on is distinct from excluded.notified_on
                        returning\s""" + COLUMNS)
                .param("code", code)
                .param("at", Timestamp.from(at))
                .param("day", day)
                .query((rs, n) -> link(rs))
                .optional();
    }

    private static TrackedLink link(ResultSet rs) throws SQLException {
        return new TrackedLink(rs.getString("code"), rs.getString("company"), rs.getString("role"),
                rs.getObject("sent_on", LocalDate.class), instant(rs, "created_at"));
    }

    private static Instant instant(ResultSet rs, String column) throws SQLException {
        Timestamp ts = rs.getTimestamp(column);
        return ts == null ? null : ts.toInstant();
    }

    private static List<String> strings(Array array) throws SQLException {
        return array == null ? List.of() : Arrays.asList((String[]) array.getArray());
    }
}
