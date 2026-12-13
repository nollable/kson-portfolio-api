package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.application.visitor.port.out.VisitorCounter;
import nu.kson.portfolio.domain.stats.StatsEvent;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;

/**
 * The counter is one row in {@code visitor_counter} (Flyway V4), the visits are rows in
 * {@code stats_event} (V5). Plain SQL instead of JPA: one statement inserts the visit and adds
 * the number of inserted rows (0 or 1) to the total, so a repeat visit or two requests at the
 * same time can never count twice.
 */
@Component
public class VisitorCounterJdbcAdapter implements VisitorCounter {

    private static final String INCREMENT_IF_FIRST = "with inserted as (" + StatsEventSql.INSERT + " returning 1) "
            + "update visitor_counter set total = total + (select count(*) from inserted) where id = 1 returning total";

    private final JdbcClient jdbc;

    public VisitorCounterJdbcAdapter(DataSource dataSource) {
        this.jdbc = JdbcClient.create(dataSource);
    }

    @Override
    public long incrementIfFirstVisit(StatsEvent visit) {
        long total = StatsEventSql.bind(jdbc.sql(INCREMENT_IF_FIRST), visit)
                .query(Long.class)
                .single();
        return total;
    }

    @Override
    public void recordLinkOpen(StatsEvent open) {
        StatsEventSql.bind(jdbc.sql(StatsEventSql.INSERT), open).update();
    }

    @Override
    public long current() {
        return jdbc.sql("select total from visitor_counter where id = 1")
                .query(Long.class)
                .single();
    }
}
