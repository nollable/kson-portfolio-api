package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.application.stats.port.out.DailySaltStore;
import nu.kson.portfolio.application.stats.port.out.EventStore;
import nu.kson.portfolio.domain.stats.DailyCount;
import nu.kson.portfolio.domain.stats.LabelCount;
import nu.kson.portfolio.domain.stats.StatsEvent;
import nu.kson.portfolio.domain.stats.StatsSummary;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;

/** Tables {@code stats_event} and {@code stats_salt} from Flyway V5, referrer from V6. */
@Component
public class StatsJdbcAdapter implements EventStore, DailySaltStore {

    private static final int TOP_TARGETS = 30;

    private final JdbcClient jdbc;

    public StatsJdbcAdapter(DataSource dataSource) {
        this.jdbc = JdbcClient.create(dataSource);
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
        List<LabelCount> clicks = jdbc.sql("""
                        select target as label, count(*) as total from stats_event
                        where type = 'CLICK' and day between :from and :to
                        group by target order by total desc, label limit :limit""")
                .param("from", from).param("to", to).param("limit", TOP_TARGETS)
                .query(StatsJdbcAdapter::labelCount)
                .list();
        List<LabelCount> referrers = jdbc.sql("""
                        select coalesce(referrer, :direct) as label, count(*) as total from stats_event
                        where type = 'VISIT' and day between :from and :to
                        group by label order by total desc, label limit :limit""")
                .param("direct", StatsSummary.DIRECT).param("from", from).param("to", to).param("limit", TOP_TARGETS)
                .query(StatsJdbcAdapter::labelCount)
                .list();
        return new StatsSummary(from, to, days, clicks,
                visitSplit("os", from, to), visitSplit("browser", from, to), visitSplit("device", from, to), referrers);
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

    private static LabelCount labelCount(ResultSet rs, int rowNum) throws SQLException {
        return new LabelCount(rs.getString("label"), rs.getLong("total"));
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
