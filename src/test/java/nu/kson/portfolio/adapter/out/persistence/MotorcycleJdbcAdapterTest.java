package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.TestcontainersConfiguration;
import nu.kson.portfolio.domain.motorcycle.EngineSound;
import nu.kson.portfolio.domain.motorcycle.GarageMotorcycle;
import nu.kson.portfolio.domain.motorcycle.GarageSpot;
import nu.kson.portfolio.domain.motorcycle.LatestLogEntry;
import nu.kson.portfolio.domain.motorcycle.LogEntry;
import nu.kson.portfolio.domain.motorcycle.LogImageRole;
import nu.kson.portfolio.domain.motorcycle.MotorcycleImage;
import nu.kson.portfolio.domain.motorcycle.MotorcycleProfile;
import nu.kson.portfolio.domain.motorcycle.MotorcycleStatus;
import nu.kson.portfolio.domain.motorcycle.SpecRow;
import nu.kson.portfolio.domain.motorcycle.Wheels;
import nu.kson.portfolio.domain.project.Slug;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Against Postgres in Testcontainers. Every test is rolled back, so the motorcycles from the migration stay. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class MotorcycleJdbcAdapterTest {

    private static final Slug SLUG = Slug.of("test-bike");

    private final MotorcycleJdbcAdapter reader;
    private final JdbcClient jdbc;
    private final MockMvc mockMvc;
    private UUID id;

    @Autowired
    MotorcycleJdbcAdapterTest(MotorcycleJdbcAdapter reader, JdbcClient jdbc, WebApplicationContext context) {
        this.reader = reader;
        this.jdbc = jdbc;
        this.mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    @BeforeEach
    void addMotorcycle() {
        id = UUID.randomUUID();
        jdbc.sql("""
                        insert into motorcycle (id, slug, name, summary, status, fallback_shape, created_at, updated_at)
                        values (:id, 'test-bike', 'Test', 'Räksmörgås', 'DONE', 'SPORT', now(), now())""")
                .param("id", id).update();
    }

    private void set(String assignment) {
        jdbc.sql("update motorcycle set " + assignment + " where id = :id").param("id", id).update();
    }

    private void addSprite(String url, String lamp, boolean current) {
        jdbc.sql("""
                        insert into motorcycle_sprite (id, motorcycle_id, image_url, lamp_x, lamp_y, lamp_w, lamp_h, is_current, created_at)
                        values (gen_random_uuid(), :id, :url, %s, :current, now())""".formatted(lamp))
                .param("id", id).param("url", url).param("current", current).update();
    }

    private UUID addImage(int sortOrder, boolean cover) {
        UUID image = UUID.randomUUID();
        jdbc.sql("""
                        insert into motorcycle_image (id, motorcycle_id, image_url, width, height, cover, sort_order, created_at)
                        values (:image, :id, '/api/images/motorcycles/a.webp', 200, 100, :cover, :sortOrder, now())""")
                .param("image", image).param("id", id).param("cover", cover).param("sortOrder", sortOrder).update();
        return image;
    }

    private UUID addLog(String title, String date) {
        UUID entry = UUID.randomUUID();
        jdbc.sql("""
                        insert into motorcycle_log_entry (id, motorcycle_id, entry_date, category, title, created_at, updated_at)
                        values (:entry, :id, cast(:date as date), 'ENGINE', :title, now(), now())""")
                .param("entry", entry).param("id", id).param("date", date).param("title", title).update();
        return entry;
    }

    private void addLogImage(UUID entry, UUID image, String role, int sortOrder) {
        jdbc.sql("insert into motorcycle_log_image (entry_id, image_id, role, sort_order) values (:e, :i, :role, :sortOrder)")
                .param("e", entry).param("i", image).param("role", role).param("sortOrder", sortOrder).update();
    }

    private MotorcycleProfile read() {
        return reader.findBySlug(SLUG).orElseThrow();
    }

    @Test
    void unknownSlugIsEmpty() {
        assertThat(reader.findBySlug(Slug.of("missing-bike"))).isEmpty();
    }

    @Test
    void readsAMotorcycleWithOnlyTheRequiredFields() {
        MotorcycleProfile profile = read();
        assertThat(profile.motorcycle().id()).isEqualTo(id);
        assertThat(profile.motorcycle().version()).isZero();
        assertThat(profile.motorcycle().details().summary()).isEqualTo("Räksmörgås");
        assertThat(profile.motorcycle().details().modelYear()).isNull();
        assertThat(profile.motorcycle().details().specs()).isEmpty();
        assertThat(profile.garage().sprite()).isNull();
        assertThat(profile.images()).isEmpty();
        assertThat(profile.log()).isEmpty();
    }

    @Test
    void readsEveryOptionalField() {
        set("""
                model_year = 1999, summary_en = 'S', description = 'D', description_en = 'E', status = 'PLANNED', hidden = true,
                acquired_year = 2010, garage_spot = 'RIGHT_3', engine_sound = 'V_TWIN', fuse_box = true, sort_order = 7""");
        var d = read().motorcycle().details();
        assertThat(d.modelYear()).isEqualTo(1999);
        assertThat(List.of(d.summaryEn(), d.description(), d.descriptionEn())).containsExactly("S", "D", "E");
        assertThat(d.garageSpot()).isEqualTo(GarageSpot.RIGHT_3);
        assertThat(d.engineSound()).isEqualTo(EngineSound.V_TWIN);
        assertThat(d.status()).isEqualTo(MotorcycleStatus.PLANNED);
        assertThat(List.of(d.acquiredYear(), d.sortOrder())).containsExactly(2010, 7);
        assertThat(d.hidden() && d.fuseBox()).isTrue();
    }

    @Test
    void readsTheYearOfSale() {
        set("status = 'SOLD', sold_year = 2019");
        assertThat(read().motorcycle().details().soldYear()).isEqualTo(2019);
    }

    @Test
    void theDatabaseRefusesTwoMotorcyclesOnTheSameSpot() {
        assertThatThrownBy(() -> set("garage_spot = 'LIFT'"))
                .isInstanceOf(DataIntegrityViolationException.class).hasMessageContaining("motorcycle_one_per_garage_spot");
    }

    @Test
    void specsAreReadFromJsonbInOrder() {
        set("""
                specs = '[{"label":"Motor","labelEn":"Engine","value":"549 cc","valueEn":""},
                          {"label":"Växlar","labelEn":"","value":"6","valueEn":""}]'""");
        assertThat(read().motorcycle().details().specs())
                .containsExactly(new SpecRow("Motor", "Engine", "549 cc", ""), new SpecRow("Växlar", "", "6", ""));
    }

    @Test
    void theDatabaseRefuses13Specs() {
        assertThatThrownBy(() -> set("specs = (select jsonb_agg(n) from generate_series(1, 13) n)"))
                .isInstanceOf(DataIntegrityViolationException.class).hasMessageContaining("motorcycle_specs_max_12");
    }

    @Test
    void theDatabaseRefusesSpecsThatAreNotAList() {
        assertThatThrownBy(() -> set("specs = '{}'"))
                .isInstanceOf(DataIntegrityViolationException.class).hasMessageContaining("motorcycle_specs_max_12");
    }

    @Test
    void theDatabaseRefusesASoldYearWithoutSold() {
        assertThatThrownBy(() -> set("sold_year = 2019"))
                .isInstanceOf(DataIntegrityViolationException.class).hasMessageContaining("motorcycle_sold_year_needs_sold");
    }

    @Test
    void theDatabaseRefusesTwoMotorcyclesWithTheSameSlug() {
        assertThatThrownBy(() -> set("slug = 'ktm-690-smc'"))
                .isInstanceOf(DataIntegrityViolationException.class).hasMessageContaining("motorcycle_slug_key");
    }

    @Test
    void onlyTheCurrentSpriteIsRead() {
        addSprite("/old.png", "null, null, null, null", false);
        addSprite("/new.png", "82, 16, 3, 6", true);

        assertThat(reader.findAll()).filteredOn(g -> g.motorcycle().slug().equals(SLUG)).singleElement()
                .extracting(GarageMotorcycle::sprite)
                .satisfies(s -> assertThat(s.imageUrl()).isEqualTo("/new.png"))
                .satisfies(s -> assertThat(s.lamp().h()).isEqualTo(6));
    }

    @Test
    void theDatabaseRefusesTwoCurrentSprites() {
        addSprite("/old.png", "null, null, null, null", true);
        assertThatThrownBy(() -> addSprite("/new.png", "null, null, null, null", true))
                .isInstanceOf(DataIntegrityViolationException.class).hasMessageContaining("motorcycle_sprite_one_current");
    }

    @Test
    void theDatabaseRefusesHalfALamp() {
        assertThatThrownBy(() -> addSprite("/new.png", "1, 2, 3, null", true))
                .isInstanceOf(DataIntegrityViolationException.class).hasMessageContaining("motorcycle_sprite_whole_lamp");
    }

    private void setWheels(String wheels) {
        jdbc.sql("""
                        update motorcycle_sprite set (rear_x, rear_y, front_x, front_y, wheel_r) = (%s)
                        where motorcycle_id = :id""".formatted(wheels)).param("id", id).update();
    }

    @Test
    void theWheelsAreRead() {
        addSprite("/new.png", "null, null, null, null", true);
        assertThat(read().garage().sprite().wheels()).isNull();
        setWheels("22, 50, 90, 51, 9");
        assertThat(read().garage().sprite().wheels()).isEqualTo(new Wheels(22, 50, 90, 51, 9));
    }

    @Test
    void theDatabaseRefusesWheelsWithoutARadius() {
        addSprite("/new.png", "null, null, null, null", true);
        assertThatThrownBy(() -> setWheels("22, 50, 90, 50, null"))
                .isInstanceOf(DataIntegrityViolationException.class).hasMessageContaining("motorcycle_sprite_all_wheels");
    }

    @Test
    void theDatabaseRefusesWheelsOutsideTheSprite() {
        addSprite("/new.png", "null, null, null, null", true);
        assertThatThrownBy(() -> setWheels("22, 50, 90, 56, 9"))
                .isInstanceOf(DataIntegrityViolationException.class).hasMessageContaining("motorcycle_sprite_wheels_inside");
    }

    @Test
    void imagesComeInGalleryOrder() {
        UUID last = addImage(2, false);
        UUID first = addImage(1, true);
        assertThat(read().images()).extracting(MotorcycleImage::id).containsExactly(first, last);
    }

    @Test
    void theDatabaseRefusesTwoCovers() {
        addImage(1, true);
        assertThatThrownBy(() -> addImage(2, true))
                .isInstanceOf(DataIntegrityViolationException.class).hasMessageContaining("motorcycle_image_one_cover");
    }

    @Test
    void theLogIsNewestFirstWithItsImagesInOrder() {
        UUID after = addImage(1, false);
        UUID before = addImage(2, false);
        addLog("Äldre", "2025-05-01");
        UUID newest = addLog("Nyare", "2025-06-01");
        addLogImage(newest, after, "AFTER", 1);
        addLogImage(newest, before, "BEFORE", 0);

        List<LogEntry> log = read().log();

        assertThat(log).extracting(LogEntry::title).containsExactly("Nyare", "Äldre");
        assertThat(log.getFirst().images()).extracting(i -> i.image().id()).containsExactly(before, after);
        assertThat(log.getFirst().images().getFirst().role()).isEqualTo(LogImageRole.BEFORE);
        assertThat(log.getLast().images()).isEmpty();
    }

    @Test
    void latestLogEntriesOnlyComeFromTheGivenMotorcycles() {
        addLog("Äldre", "2025-05-01");
        addLog("Nyare", "2025-06-01");

        assertThat(reader.latestLogEntries(List.of(id), 1)).singleElement()
                .extracting(LatestLogEntry::title, e -> e.motorcycleSlug().value()).containsExactly("Nyare", "test-bike");
        assertThat(reader.latestLogEntries(List.of(UUID.randomUUID()), 10)).isEmpty();
        assertThat(reader.latestLogEntries(List.of(), 10)).isEmpty();
    }

    @Test
    void deletingAMotorcycleDeletesEverythingThatBelongsToIt() {
        addSprite("/new.png", "null, null, null, null", true);
        addLogImage(addLog("Logg", "2025-05-01"), addImage(1, false), "NORMAL", 0);

        jdbc.sql("delete from motorcycle where id = :id").param("id", id).update();

        assertThat(jdbc.sql("""
                        select (select count(*) from motorcycle_sprite where motorcycle_id = :id)
                             + (select count(*) from motorcycle_image where motorcycle_id = :id)
                             + (select count(*) from motorcycle_log_entry where motorcycle_id = :id)
                             + (select count(*) from motorcycle_log_image)""")
                .param("id", id).query(Long.class).single()).isZero();
    }

    /** Through the whole application, so that nothing between the database and the browser lets it out. */
    @Test
    void aHiddenMotorcycleIsNowhereInThePublicApi() throws Exception {
        addLog("Hemligt", "2025-05-01");
        mockMvc.perform(get("/api/motorcycles")).andExpect(jsonPath("$[?(@.slug == 'test-bike')]").exists());
        mockMvc.perform(get("/api/motorcycles/test-bike")).andExpect(status().isOk());
        mockMvc.perform(get("/api/motorcycle-log")).andExpect(jsonPath("$[?(@.title == 'Hemligt')]").exists());

        set("hidden = true");

        mockMvc.perform(get("/api/motorcycles")).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.slug == 'test-bike')]").doesNotExist());
        mockMvc.perform(get("/api/motorcycles/test-bike")).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/motorcycle-log").param("limit", "10")).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.title == 'Hemligt')]").doesNotExist());
    }

    /** V20 and V22 to V25 fill the garage, so it is not empty when the page goes live. */
    @Test
    void theGarageOpensWithTwelveMotorcycles() throws Exception {
        jdbc.sql("delete from motorcycle where id = :id").param("id", id).update();
        mockMvc.perform(get("/api/motorcycles"))
                .andExpect(jsonPath("$[*].slug", contains("harley-chopper", "suzuki-gs-1000-1982",
                        "suzuki-gs-550-1978", "suzuki-gs-550-1980", "suzuki-bandit-1200s-2002", "crescent-1260",
                        "harley-night-train-1999", "suzuki-bandit-1200s-silver", "ktm-690-smc",
                        "suzuki-gsx-r-1000-2003", "honda-crf450r-2009", "ktm-450-exc")))
                .andExpect(jsonPath("$[*].status", contains("DONE", "RENOVATING", "IN_PROGRESS", "RIDING", "RIDING",
                        "PLANNED", "SOLD", "SOLD", "SOLD", "SOLD", "SOLD", "SOLD")))
                .andExpect(jsonPath("$[*].garageSpot", contains("LEFT_1", "LIFT", "LEFT_2", "RIGHT_1", "RIGHT_2", "LEFT_3",
                        null, null, null, null, null, null)))
                .andExpect(jsonPath("$[*].engineSound", contains("V_TWIN", "FOUR", "FOUR", "FOUR", "FOUR", "SINGLE",
                        "V_TWIN", "FOUR", "SINGLE", "FOUR", "SINGLE", "SINGLE")))
                .andExpect(jsonPath("$[?(@.summaryEn == '')]").doesNotExist())
                .andExpect(jsonPath("$[8].sprite.imageUrl").value("/sprites/mc/ktm-690-smc.png"))
                // The motocross bike has no headlight, so it is not in these lists.
                .andExpect(jsonPath("$[10].sprite.lamp").value(nullValue()))
                .andExpect(jsonPath("$[*].sprite.lamp.x", contains(77, 83, 82, 84, 86, 88, 94, 86, 88, 93, 89)))
                .andExpect(jsonPath("$[*].sprite.lamp.y", contains(17, 15, 16, 15, 20, 24, 17, 20, 19, 22, 15)))
                .andExpect(jsonPath("$[*].sprite.lamp.w", contains(3, 4, 3, 3, 5, 3, 3, 5, 3, 5, 3)))
                .andExpect(jsonPath("$[*].sprite.lamp.h", contains(4, 7, 6, 7, 5, 5, 7, 5, 4, 6, 5)));
        mockMvc.perform(get("/api/motorcycles/suzuki-gs-550-1978")).andExpect(jsonPath("$.fuseBox").value(true));
    }
}
