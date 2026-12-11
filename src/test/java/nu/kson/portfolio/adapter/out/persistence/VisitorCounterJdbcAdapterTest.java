package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import static org.assertj.core.api.Assertions.assertThat;

/** Runs against Postgres in Testcontainers, so the V4 migration and the SQL are tested for real. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class VisitorCounterJdbcAdapterTest {

    private final VisitorCounterJdbcAdapter counter;

    @Autowired
    VisitorCounterJdbcAdapterTest(VisitorCounterJdbcAdapter counter) {
        this.counter = counter;
    }

    @Test
    void incrementAddsOneAndReturnsTheNewTotal() {
        long before = counter.current();
        assertThat(counter.increment()).isEqualTo(before + 1);
        assertThat(counter.current()).isEqualTo(before + 1);
    }

    @Test
    void currentDoesNotCount() {
        long before = counter.current();
        counter.current();
        assertThat(counter.current()).isEqualTo(before);
    }
}
