package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.application.visitor.port.out.VisitorCounter;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;

/**
 * The counter is one row in {@code visitor_counter} (Flyway V4). Plain SQL instead of JPA:
 * {@code update ... returning} adds and reads in one atomic statement, so two visitors at the
 * same time can never get the same number.
 */
@Component
public class VisitorCounterJdbcAdapter implements VisitorCounter {

    private final JdbcClient jdbc;

    public VisitorCounterJdbcAdapter(DataSource dataSource) {
        this.jdbc = JdbcClient.create(dataSource);
    }

    @Override
    public long increment() {
        return jdbc.sql("update visitor_counter set total = total + 1 where id = 1 returning total")
                .query(Long.class)
                .single();
    }

    @Override
    public long current() {
        return jdbc.sql("select total from visitor_counter where id = 1")
                .query(Long.class)
                .single();
    }
}
