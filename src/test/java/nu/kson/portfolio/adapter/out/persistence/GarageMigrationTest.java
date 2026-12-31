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

import static org.assertj.core.api.Assertions.assertThat;

/** V21 and V22 on a database that already has V20 and has been changed in admin. It is a schema of its own in Postgres. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class GarageMigrationTest {

    private static final String SCHEMA = "garage_migration";

    private final DataSource dataSource;
    private final JdbcClient jdbc;

    @Autowired
    GarageMigrationTest(DataSource dataSource, JdbcClient jdbc) {
        this.dataSource = dataSource;
        this.jdbc = jdbc;
    }

    @BeforeEach
    void migrateToV20() {
        dropSchema();
        migrateTo("20");
    }

    @AfterEach
    void dropSchema() {
        jdbc.sql("drop schema if exists " + SCHEMA + " cascade").update();
    }

    private void migrateTo(String version) {
        Flyway.configure().dataSource(dataSource).schemas(SCHEMA).target(version).load().migrate();
    }

    private void change(String slug, String assignment) {
        jdbc.sql("update " + SCHEMA + ".motorcycle set " + assignment + " where slug = :slug").param("slug", slug).update();
    }

    private void add(String slug, String status, boolean onLift, boolean hidden, int sortOrder) {
        jdbc.sql("insert into " + SCHEMA + """
                        .motorcycle (id, slug, name, summary, status, on_lift, hidden, fallback_shape, sort_order, created_at, updated_at)
                        values (gen_random_uuid(), :slug, 'Egen', 'Egen text', :status, :onLift, :hidden, 'SPORT', :sortOrder, now(), now())""")
                .param("slug", slug).param("status", status).param("onLift", onLift).param("hidden", hidden)
                .param("sortOrder", sortOrder).update();
    }

    private String spot(String slug) {
        return (String) row(slug).get("garage_spot");
    }

    private Map<String, Object> row(String slug) {
        return jdbc.sql("select * from " + SCHEMA + ".motorcycle where slug = :slug").param("slug", slug).query().singleRow();
    }

    /** The wheels of every sprite the motorcycle has. */
    private List<String> wheels(String slug) {
        return jdbc.sql("select concat_ws(',', rear_x, rear_y, front_x, front_y, wheel_r) from " + SCHEMA + ".motorcycle_sprite s join "
                        + SCHEMA + ".motorcycle m on m.id = s.motorcycle_id where m.slug = :slug")
                .param("slug", slug).query(String.class).list();
    }

    @Test
    void theMotorcyclesFromV20GetTheirSpotsSoundsAndWheels() {
        migrateTo("22");

        assertThat(jdbc.sql("select concat_ws(' ', slug, garage_spot, engine_sound) from " + SCHEMA
                + ".motorcycle where status <> 'SOLD'").query(String.class).list()).containsExactlyInAnyOrder(
                "harley-chopper LEFT_1 V_TWIN", "suzuki-gs-1000-1982 LIFT FOUR", "suzuki-gs-550-1978 LEFT_2 FOUR",
                "suzuki-gs-550-1980 RIGHT_1 FOUR", "suzuki-bandit-1200s-2002 RIGHT_2 FOUR", "crescent-1260 LEFT_3 SINGLE");
        assertThat(wheels("harley-chopper")).containsExactly("19,47,97,47,11");
        assertThat(wheels("suzuki-gs-1000-1982")).containsExactly("22,50,90,50,9");
        assertThat(wheels("crescent-1260")).containsExactly("36,53,83,53,6");
        assertThat(wheels("ktm-690-smc")).containsExactly("");
    }

    @Test
    void whatTheOwnerHasChangedIsNotOverwritten() {
        change("suzuki-gs-550-1978", "name = 'Eget namn', summary = 'Egen text', status = 'DONE', hidden = true, version = 4");
        Map<String, Object> before = row("suzuki-gs-550-1978");

        migrateTo("22");

        Map<String, Object> after = row("suzuki-gs-550-1978");
        before.remove("on_lift");
        assertThat(after).containsAllEntriesOf(before);
        assertThat(after).containsEntry("garage_spot", "LEFT_2");
    }

    @Test
    void anOwnMotorcycleKeepsEverythingAndGetsTheStandardValues() {
        add("egen-hoj", "RIDING", false, false, 3);
        Map<String, Object> before = row("egen-hoj");

        migrateTo("22");

        before.remove("on_lift");
        assertThat(row("egen-hoj")).containsAllEntriesOf(before)
                .containsEntry("garage_spot", null).containsEntry("engine_sound", "NONE");
    }

    @Test
    void theOneOnTheLiftStaysThere() {
        change("suzuki-gs-1000-1982", "on_lift = false");
        change("harley-chopper", "on_lift = true");

        migrateTo("22");

        assertThat(spot("harley-chopper")).isEqualTo("LIFT");
        assertThat(spot("suzuki-gs-1000-1982")).isNull();
    }

    @Test
    void onlyTheFirstVisibleOneKeepsTheLift() {
        add("dold-hoj", "RIDING", true, true, 0);
        add("sist-hoj", "RIDING", true, false, 9);

        migrateTo("22");

        assertThat(spot("suzuki-gs-1000-1982")).isEqualTo("LIFT");
        assertThat(spot("dold-hoj")).isNull();
        assertThat(spot("sist-hoj")).isNull();
    }

    @Test
    void aSoldMotorcycleGetsNoSpot() {
        change("harley-chopper", "status = 'SOLD'");
        change("suzuki-gs-1000-1982", "status = 'SOLD'");

        migrateTo("22");

        assertThat(spot("harley-chopper")).isNull();
        assertThat(spot("suzuki-gs-1000-1982")).isNull();
    }

    @Test
    void aDeletedMotorcycleIsNotPutBack() {
        jdbc.sql("delete from " + SCHEMA + ".motorcycle where slug = 'harley-chopper'").update();

        migrateTo("22");

        assertThat(jdbc.sql("select slug from " + SCHEMA + ".motorcycle").query(String.class).list())
                .hasSize(8).doesNotContain("harley-chopper");
    }

    @Test
    void anUploadedPictureGetsNoWheels() {
        jdbc.sql("update " + SCHEMA + ".motorcycle_sprite set image_url = '/api/images/motorcycles/a.png' where motorcycle_id = "
                + "(select id from " + SCHEMA + ".motorcycle where slug = 'harley-chopper')").update();

        migrateTo("22");

        assertThat(wheels("harley-chopper")).containsExactly("");
    }

    @Test
    void anOwnCrescentIsLeftAlone() {
        add("crescent-1260", "RIDING", false, false, 2);

        migrateTo("22");

        assertThat(row("crescent-1260")).containsEntry("name", "Egen").containsEntry("status", "RIDING")
                .containsEntry("garage_spot", null).containsEntry("engine_sound", "NONE");
        assertThat(wheels("crescent-1260")).isEmpty();
    }

    private List<String> lamps(String slug) {
        return jdbc.sql("select concat_ws(',', lamp_x, lamp_y, lamp_w, lamp_h) from " + SCHEMA + ".motorcycle_sprite s join "
                        + SCHEMA + ".motorcycle m on m.id = s.motorcycle_id where m.slug = :slug")
                .param("slug", slug).query(String.class).list();
    }

    @Test
    void theGsxrIsAddedLastAsSold() {
        add("sist-hoj", "RIDING", false, false, 30);

        migrateTo("23");

        // V22 has already added the Crescent as number 31.
        assertThat(row("suzuki-gsx-r-1000-2003")).containsEntry("status", "SOLD").containsEntry("sort_order", 32)
                .containsEntry("garage_spot", null);
        assertThat(wheels("suzuki-gsx-r-1000-2003")).containsExactly("24,50,92,50,9");
    }

    @Test
    void anOwnGsxrIsLeftAlone() {
        add("suzuki-gsx-r-1000-2003", "SOLD", false, false, 2);

        migrateTo("23");

        assertThat(row("suzuki-gsx-r-1000-2003")).containsEntry("name", "Egen");
        assertThat(wheels("suzuki-gsx-r-1000-2003")).isEmpty();
    }

    @Test
    void onlyTheBundledNightTrainGetsANewLamp() {
        migrateTo("22");
        jdbc.sql("insert into " + SCHEMA + ".motorcycle_sprite (id, motorcycle_id, image_url, lamp_x, lamp_y, lamp_w, lamp_h, is_current, created_at) "
                + "select gen_random_uuid(), id, '/api/images/motorcycles/a.png', 85, 13, 3, 6, false, now() from " + SCHEMA
                + ".motorcycle where slug = 'harley-night-train-1999'").update();

        migrateTo("23");

        assertThat(lamps("harley-night-train-1999")).containsExactlyInAnyOrder("94,17,3,7", "85,13,3,6");
    }

    @Test
    void theHondaAndTheExcAreAddedLastAsSold() {
        migrateTo("24");

        // The Crescent is number 8 and the GSX-R number 9.
        assertThat(row("honda-crf450r-2009")).containsEntry("status", "SOLD").containsEntry("sort_order", 10);
        assertThat(row("ktm-450-exc")).containsEntry("status", "SOLD").containsEntry("sort_order", 11).containsEntry("model_year", null);
        assertThat(lamps("honda-crf450r-2009")).containsExactly("");
        assertThat(lamps("ktm-450-exc")).containsExactly("89,15,3,5");
        assertThat(wheels("ktm-450-exc")).containsExactly("24,47,96,47,11");
    }

    @Test
    void anOwnExcIsLeftAloneAndTheHondaIsStillAdded() {
        add("ktm-450-exc", "SOLD", false, false, 2);

        migrateTo("24");

        assertThat(row("ktm-450-exc")).containsEntry("name", "Egen");
        assertThat(lamps("ktm-450-exc")).isEmpty();
        assertThat(wheels("honda-crf450r-2009")).containsExactly("24,47,96,47,11");
    }

    @Test
    void theSoldOnesGetASoundAndWheels() {
        migrateTo("25");

        assertThat(jdbc.sql("select concat_ws(' ', slug, engine_sound) from " + SCHEMA + ".motorcycle where status = 'SOLD'")
                .query(String.class).list()).containsExactlyInAnyOrder(
                "harley-night-train-1999 V_TWIN", "suzuki-bandit-1200s-silver FOUR", "ktm-690-smc SINGLE",
                "suzuki-gsx-r-1000-2003 FOUR", "honda-crf450r-2009 SINGLE", "ktm-450-exc SINGLE");
        assertThat(wheels("harley-night-train-1999")).containsExactly("27,48,101,48,10");
        assertThat(wheels("ktm-690-smc")).containsExactly("25,47,96,49,10");
    }

    @Test
    void aSoundAndAnUploadedPictureOfTheOwnersAreLeftAlone() {
        migrateTo("24");
        change("ktm-690-smc", "engine_sound = 'V_TWIN'");
        jdbc.sql("update " + SCHEMA + ".motorcycle_sprite set image_url = '/api/images/motorcycles/a.png' where motorcycle_id = "
                + "(select id from " + SCHEMA + ".motorcycle where slug = 'ktm-690-smc')").update();

        migrateTo("25");

        assertThat(row("ktm-690-smc")).containsEntry("engine_sound", "V_TWIN");
        assertThat(wheels("ktm-690-smc")).containsExactly("");
    }
}
