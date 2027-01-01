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
import java.util.Map;
import java.util.TreeMap;

import static org.assertj.core.api.Assertions.assertThat;

/** V31 and V32 on a database that has been used. It is a schema of its own in Postgres. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class HomelabMigrationTest {

    private static final String SCHEMA = "homelab_migration";

    private final DataSource dataSource;
    private final JdbcClient jdbc;

    @Autowired
    HomelabMigrationTest(DataSource dataSource, JdbcClient jdbc) {
        this.dataSource = dataSource;
        this.jdbc = jdbc;
    }

    @BeforeEach
    void migrateToV30() {
        dropSchema();
        migrateTo("30");
    }

    @AfterEach
    void dropSchema() {
        jdbc.sql("drop schema if exists " + SCHEMA + " cascade").update();
    }

    private void migrateTo(String version) {
        Flyway.configure().dataSource(dataSource).schemas(SCHEMA).target(version).load().migrate();
    }

    private List<String> tables() {
        return jdbc.sql("""
                        select table_name from information_schema.tables
                        where table_schema = :schema and table_name <> 'flyway_schema_history' order by 1""")
                .param("schema", SCHEMA).query(String.class).list();
    }

    /** Every row of every table, as text. */
    private Map<String, List<String>> content() {
        Map<String, List<String>> result = new TreeMap<>();
        for (String table : tables()) {
            result.put(table, jdbc.sql("select t::text from " + SCHEMA + "." + table + " t order by 1").query(String.class).list());
        }
        return result;
    }

    private Map<String, String> columns() {
        Map<String, String> result = new TreeMap<>();
        jdbc.sql("""
                        select table_name || '.' || column_name as name, concat_ws(' ', data_type, is_nullable, column_default) as type
                        from information_schema.columns where table_schema = :schema""")
                .param("schema", SCHEMA).query().listOfRows()
                .forEach(row -> result.put((String) row.get("name"), (String) row.get("type")));
        return result;
    }

    @Test
    void addsTheTablesAndChangesNothingElse() {
        jdbc.sql("insert into " + SCHEMA + ".uptime_sample (node_id, sampled_at, online) values ('homelab-pi5', now(), true), "
                + "('ha-pi4', now(), false)").update();
        jdbc.sql("insert into " + SCHEMA + ".site_version (content, published_at) values ('{\"texts\": {}}', now())").update();
        Map<String, List<String>> content = content();
        Map<String, String> columns = columns();
        assertThat(content.get("uptime_sample")).hasSize(2);
        assertThat(content.get("motorcycle")).isNotEmpty();

        migrateTo("31");

        assertThat(content()).containsAllEntriesOf(content);
        assertThat(columns()).containsAllEntriesOf(columns);
        assertThat(tables()).filteredOn(table -> !content.containsKey(table))
                .containsExactly("deploy_run", "machine", "machine_import", "node_metric_sample");
    }

    /** The migrations are public, so the machines are moved in code instead. */
    @Test
    void theNewTablesAreEmpty() {
        migrateTo("31");

        assertThat(content()).containsEntry("machine", List.of()).containsEntry("machine_import", List.of())
                .containsEntry("node_metric_sample", List.of()).containsEntry("deploy_run", List.of());
    }

    @Test
    void theMachinesThatExistGetAUidEachAndKeepTheRest() {
        migrateTo("31");
        jdbc.sql("insert into " + SCHEMA + ".machine (id, display_name, kind, address, version) values "
                + "('homelab-pi5', 'Pi 5', 'PI', '192.0.2.10', 3), ('ha-pi4', 'Pi 4', 'PI', '192.0.2.11', 0)").update();
        Map<String, List<String>> content = content();
        Map<String, String> columns = columns();

        migrateTo("32");

        assertThat(jdbc.sql("select uid from " + SCHEMA + ".machine order by uid").query(Long.class).list()).containsExactly(1L, 2L);
        assertThat(columns()).containsAllEntriesOf(columns).hasSize(columns.size() + 1);
        jdbc.sql("alter table " + SCHEMA + ".machine drop column uid").update();
        assertThat(content()).isEqualTo(content);
    }
}
