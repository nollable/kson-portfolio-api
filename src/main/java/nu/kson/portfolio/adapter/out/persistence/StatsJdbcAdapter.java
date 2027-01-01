package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.application.stats.port.out.DailySaltStore;
import nu.kson.portfolio.application.stats.port.out.EventStore;
import nu.kson.portfolio.domain.stats.AreaStats;
import nu.kson.portfolio.domain.stats.CampaignStats;
import nu.kson.portfolio.domain.stats.DailyCount;
import nu.kson.portfolio.domain.stats.DayVisits;
import nu.kson.portfolio.domain.stats.HourCount;
import nu.kson.portfolio.domain.stats.LabelCount;
import nu.kson.portfolio.domain.stats.Location;
import nu.kson.portfolio.domain.stats.PeriodTotals;
import nu.kson.portfolio.domain.stats.RecentVisit;
import nu.kson.portfolio.domain.stats.SiteArea;
import nu.kson.portfolio.domain.stats.StatsDetails;
import nu.kson.portfolio.domain.stats.StatsEvent;
import nu.kson.portfolio.domain.stats.StatsSummary;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Array;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Tables {@code stats_event} and {@code stats_salt} from Flyway V5, referrer from V6, location and campaign from V9.
 * The period totals also count {@code contact_message} (V8).
 */
@Component
public class StatsJdbcAdapter implements EventStore, DailySaltStore {

    private static final int TOP = 30;
    /** Higher than TOP: the contact and CV figures are added up from the clicks, so none may be cut off. */
    private static final int MAX_CLICK_TARGETS = 500;

    private final JdbcClient jdbc;
    private final String zone;

    /** @param zone the statistics time zone, for the weekday and hour of visits */
    public StatsJdbcAdapter(DataSource dataSource, @Value("${stats.zone:Europe/Stockholm}") String zone) {
        this.jdbc = JdbcClient.create(dataSource);
        this.zone = zone;
    }

    @Override
    public boolean record(StatsEvent event) {
        return StatsEventSql.bind(jdbc.sql(StatsEventSql.INSERT), event).update() == 1;
    }

    @Override
    public StatsSummary summarize(LocalDate from, LocalDate to) {
        List<DailyCount> days = jdbc.sql("""
                        select day,
                               count(*) filter (where type = 'VISIT') as visits,
                               count(*) filter (where type = 'CLICK') as clicks
                        from stats_event where day between :from and :to
                        group by day order by day""")
                .param("from", from).param("to", to)
                .query((rs, n) -> new DailyCount(rs.getObject("day", LocalDate.class),
                        rs.getLong("visits"), rs.getLong("clicks")))
                .list();
        List<LabelCount> referrers = jdbc.sql("""
                        select coalesce(referrer, :direct) as label, count(*) as total from stats_event
                        where type = 'VISIT' and day between :from and :to
                        group by label order by total desc, label limit :limit""")
                .param("direct", StatsSummary.DIRECT).param("from", from).param("to", to).param("limit", TOP)
                .query(StatsJdbcAdapter::labelCount)
                .list();
        StatsDetails details = new StatsDetails(targets("PAGEVIEW", from, to, TOP), targets("SECTION", from, to, TOP),
                visitCounts("country", from, to), visitCounts("city || ', ' || coalesce(country, '?')", from, to),
                campaigns(from, to), hours(from, to), totals(from, to), PeriodTotals.EMPTY, lastSeen(), bestDay(),
                List.of());
        return new StatsSummary(from, to, days, targets("CLICK", from, to, MAX_CLICK_TARGETS),
                visitSplit("os", from, to), visitSplit("browser", from, to), visitSplit("device", from, to),
                referrers, details);
    }

    @Override
    public PeriodTotals totals(LocalDate from, LocalDate to) {
        return jdbc.sql("""
                        select count(*) filter (where type = 'VISIT') as visits,
                               count(*) filter (where type = 'CLICK') as clicks,
                               count(distinct visitor_hash || day::text) filter (where type = 'CLICK') as clickers,
                               (select count(*) from contact_message
                                where (received_at at time zone :zone)::date between :from and :to) as messages
                        from stats_event where day between :from and :to""")
                .param("from", from).param("to", to).param("zone", zone)
                .query((rs, n) -> new PeriodTotals(rs.getLong("visits"), rs.getLong("clicks"), rs.getLong("clickers"),
                        rs.getLong("messages")))
                .single();
    }

    @Override
    public List<RecentVisit> recent(LocalDate from, int limit) {
        return jdbc.sql("""
                        select min(created_at) as first_seen, max(created_at) as last_seen,
                               max(referrer) as referrer, max(campaign) as campaign,
                               max(country) as country, max(region) as region, max(city) as city,
                               max(os) as os, max(browser) as browser, max(device) as device,
                               coalesce(array_agg(target order by created_at) filter (where type = 'PAGEVIEW'),
                                        array[]::varchar[]) as pages,
                               coalesce(array_agg(target order by created_at) filter (where type = 'SECTION'),
                                        array[]::varchar[]) as sections,
                               coalesce(array_agg(target order by created_at) filter (where type = 'CLICK'),
                                        array[]::varchar[]) as clicks
                        from stats_event where day >= :from
                        group by coalesce(session_id, visitor_hash), day
                        order by last_seen desc limit :limit""")
                .param("from", from).param("limit", limit)
                .query((rs, n) -> new RecentVisit(instant(rs, "first_seen"), instant(rs, "last_seen"),
                        rs.getString("referrer"), rs.getString("campaign"),
                        new Location(rs.getString("country"), rs.getString("region"), rs.getString("city")),
                        rs.getString("os"), rs.getString("browser"), rs.getString("device"),
                        strings(rs.getArray("pages")), strings(rs.getArray("sections")), strings(rs.getArray("clicks"))))
                .list();
    }

    /**
     * Which area a target belongs to is decided in {@link SiteArea}. The database only gets the finished pairs,
     * and counts each visitor once per area.
     */
    @Override
    public List<AreaStats> areas(LocalDate from, LocalDate to) {
        List<LabelCount> clicks = targets("CLICK", from, to, MAX_CLICK_TARGETS);
        List<String> views = jdbc.sql("""
                        select distinct target from stats_event
                        where type in ('PAGEVIEW', 'SECTION') and day between :from and :to""")
                .param("from", from).param("to", to)
                .query(String.class)
                .list();
        return Arrays.stream(SiteArea.values())
                .map(area -> area(area, clicks.stream().filter(c -> SiteArea.ofClick(c.label()) == area).toList(),
                        views.stream().filter(area::isReachedBy).toList(), from, to))
                .toList();
    }

    private AreaStats area(SiteArea area, List<LabelCount> clicks, List<String> views, LocalDate from, LocalDate to) {
        List<String> targets = clicks.stream().map(LabelCount::label).toList();
        if (targets.isEmpty() && views.isEmpty()) {
            return new AreaStats(area, 0, 0, 0, List.of());
        }
        // An empty "in ()" is not valid SQL. No target is ever blank, so "" matches nothing.
        return jdbc.sql("""
                        select count(distinct visitor) as reached,
                               count(distinct visitor) filter (where type = 'CLICK') as clickers
                        from (select type, coalesce(session_id, visitor_hash) || day::text as visitor from stats_event
                              where day between :from and :to
                                and (type = 'CLICK' and target in (:clicks)
                                     or type in ('PAGEVIEW', 'SECTION') and target in (:views))) e""")
                .param("from", from).param("to", to)
                .param("clicks", targets.isEmpty() ? List.of("") : targets)
                .param("views", views.isEmpty() ? List.of("") : views)
                .query((rs, n) -> new AreaStats(area, rs.getLong("reached"), rs.getLong("clickers"), 0, clicks))
                .single();
    }

    /** type is one of the fixed names above, never user input. */
    private List<LabelCount> targets(String type, LocalDate from, LocalDate to, int limit) {
        return jdbc.sql("""
                        select target as label, count(*) as total from stats_event
                        where type = :type and day between :from and :to
                        group by target order by total desc, label limit :limit""")
                .param("type", type).param("from", from).param("to", to).param("limit", limit)
                .query(StatsJdbcAdapter::labelCount)
                .list();
    }

    /** column is one of the fixed names above, never user input. */
    private List<LabelCount> visitSplit(String column, LocalDate from, LocalDate to) {
        return jdbc.sql("select " + column + " as label, count(*) as total from stats_event "
                        + "where type = 'VISIT' and day between :from and :to "
                        + "group by " + column + " order by total desc, label")
                .param("from", from).param("to", to)
                .query(StatsJdbcAdapter::labelCount)
                .list();
    }

    /**
     * Visits per place, counted per tab session and day like {@link #recent}, not per VISIT row: a VISIT is only
     * stored once per IP and day and only on a tab's first load, so a second browser on the same IP or a tab
     * reopened on a later day would be left out. Sessions where the label is unknown are left out.
     * expression is fixed, never user input.
     */
    private List<LabelCount> visitCounts(String expression, LocalDate from, LocalDate to) {
        return jdbc.sql("select label, count(*) as total from (select max(" + expression + ") as label "
                        + "from stats_event where day between :from and :to "
                        + "group by coalesce(session_id, visitor_hash), day) v "
                        + "where label is not null group by label order by total desc, label limit :limit")
                .param("from", from).param("to", to).param("limit", TOP)
                .query(StatsJdbcAdapter::labelCount)
                .list();
    }

    /** Read per day, newest first, and added up here, so each hour also knows which days its visits were. */
    private List<HourCount> hours(LocalDate from, LocalDate to) {
        Map<HourSlot, List<DayVisits>> days = new LinkedHashMap<>();
        jdbc.sql("""
                        select extract(isodow from created_at at time zone :zone)::int as weekday,
                               extract(hour from created_at at time zone :zone)::int as hour_of_day,
                               day, count(*) as total
                        from stats_event where type = 'VISIT' and day between :from and :to
                        group by 1, 2, day order by 1, 2, day desc""")
                .param("zone", zone).param("from", from).param("to", to)
                .query((rs, n) -> Map.entry(new HourSlot(rs.getInt("weekday"), rs.getInt("hour_of_day")),
                        new DayVisits(rs.getObject("day", LocalDate.class), rs.getLong("total"))))
                .list()
                .forEach(e -> days.computeIfAbsent(e.getKey(), k -> new ArrayList<>()).add(e.getValue()));
        return days.entrySet().stream()
                .map(e -> new HourCount(e.getKey().weekday(), e.getKey().hour(),
                        e.getValue().stream().mapToLong(DayVisits::visits).sum(), e.getValue()))
                .toList();
    }

    private record HourSlot(int weekday, int hour) {
    }

    private List<CampaignStats> campaigns(LocalDate from, LocalDate to) {
        Map<String, List<LabelCount>> clicks = new LinkedHashMap<>();
        jdbc.sql(StatsEventSql.LINK_CLICKS)
                .param("from", from).param("to", to)
                .query((rs, n) -> Map.entry(rs.getString("campaign"), labelCount(rs, n)))
                .list()
                .forEach(e -> clicks.computeIfAbsent(e.getKey(), k -> new ArrayList<>()).add(e.getValue()));
        return jdbc.sql("""
                        select campaign, count(*) as visits, max(created_at) as last_visit,
                               coalesce(array_agg(distinct coalesce(city, country))
                                            filter (where coalesce(city, country) is not null),
                                        array[]::varchar[]) as places
                        from stats_event
                        where type = 'LINK_OPEN' and day between :from and :to
                        group by campaign order by last_visit desc""")
                .param("from", from).param("to", to)
                .query((rs, n) -> new CampaignStats(rs.getString("campaign"), rs.getLong("visits"),
                        instant(rs, "last_visit"), strings(rs.getArray("places")),
                        clicks.getOrDefault(rs.getString("campaign"), List.of())))
                .list();
    }

    private Instant lastSeen() {
        // max() gives one row even in an empty table, with null: list() copes with that, single() might not.
        List<Instant> rows = jdbc.sql("select max(created_at) as last_seen from stats_event")
                .query((rs, n) -> instant(rs, "last_seen"))
                .list();
        return rows.isEmpty() ? null : rows.get(0);
    }

    /** The day with the most visitors ever. On a tie the latest such day wins. */
    private DayVisits bestDay() {
        List<DayVisits> rows = jdbc.sql("""
                        select day, count(*) as visits from stats_event where type = 'VISIT'
                        group by day order by visits desc, day desc limit 1""")
                .query((rs, n) -> new DayVisits(rs.getObject("day", LocalDate.class), rs.getLong("visits")))
                .list();
        return rows.isEmpty() ? null : rows.get(0);
    }

    private static LabelCount labelCount(ResultSet rs, int rowNum) throws SQLException {
        return new LabelCount(rs.getString("label"), rs.getLong("total"));
    }

    private static Instant instant(ResultSet rs, String column) throws SQLException {
        Timestamp ts = rs.getTimestamp(column);
        return ts == null ? null : ts.toInstant();
    }

    private static List<String> strings(Array array) throws SQLException {
        if (array == null) {
            return List.of();
        }
        return Arrays.asList((String[]) array.getArray());
    }

    @Override
    public byte[] saltFor(LocalDate day, byte[] candidate) {
        jdbc.sql("delete from stats_salt where day < :day").param("day", day).update();
        jdbc.sql("insert into stats_salt (day, salt) values (:day, :salt) on conflict (day) do nothing")
                .param("day", day).param("salt", candidate)
                .update();
        return jdbc.sql("select salt from stats_salt where day = :day")
                .param("day", day)
                .query((rs, n) -> rs.getBytes("salt"))
                .single();
    }
}
