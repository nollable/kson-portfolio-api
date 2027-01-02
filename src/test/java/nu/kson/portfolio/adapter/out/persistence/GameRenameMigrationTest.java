package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.TestcontainersConfiguration;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

import javax.sql.DataSource;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** V33 on a database that has been used. It is a schema of its own in Postgres. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class GameRenameMigrationTest {

    private static final String SCHEMA = "game_rename_migration";

    private final DataSource dataSource;
    private final JdbcClient jdbc;

    @Autowired
    GameRenameMigrationTest(DataSource dataSource, JdbcClient jdbc) {
        this.dataSource = dataSource;
        this.jdbc = jdbc;
    }

    @BeforeEach
    void migrateToV32() {
        dropSchema();
        migrateTo("32");
    }

    @AfterEach
    void dropSchema() {
        jdbc.sql("drop schema if exists " + SCHEMA + " cascade").update();
    }

    private void migrateTo(String version) {
        Flyway.configure().dataSource(dataSource).schemas(SCHEMA).target(version).load().migrate();
    }

    private void click(String target, String session) {
        jdbc.sql("insert into " + SCHEMA + ".stats_event (type, target, visitor_hash, os, browser, device, day, created_at, session_id) "
                        + "values ('CLICK', :target, 'visitor', 'Linux', 'Firefox', 'DESKTOP', '2026-01-01', '2026-01-01T10:00:00Z', :session)")
                .param("target", target).param("session", session).update();
    }

    private List<String> clicks() {
        return jdbc.sql("select target || ' ' || coalesce(session_id, '-') from " + SCHEMA + ".stats_event").query(String.class).list();
    }

    @Test
    void movesTheClicksToTheNewNameAndLeavesTheOthers() {
        click("fun:garage-hojdhopp", "a");
        click("fun:garage-hojdhopp", null);
        click("fun:garage-snake", "a");

        migrateTo("33");

        assertThat(clicks()).containsExactlyInAnyOrder("fun:garage-k-race a", "fun:garage-k-race -", "fun:garage-snake a");
    }

    @Test
    void countsAClickThatHasBothNamesOnce() {
        click("fun:garage-hojdhopp", "a");
        click("fun:garage-k-race", "a");

        migrateTo("33");

        assertThat(clicks()).containsExactly("fun:garage-k-race a");
    }
}
