package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.motorcycle.MotorcycleService;
import nu.kson.portfolio.domain.motorcycle.EngineSound;
import nu.kson.portfolio.domain.motorcycle.GarageSpot;
import nu.kson.portfolio.domain.motorcycle.Lamp;
import nu.kson.portfolio.domain.motorcycle.LogCategory;
import nu.kson.portfolio.domain.motorcycle.LogEntry;
import nu.kson.portfolio.domain.motorcycle.LogImage;
import nu.kson.portfolio.domain.motorcycle.LogImageRole;
import nu.kson.portfolio.domain.motorcycle.MotorcycleImage;
import nu.kson.portfolio.domain.motorcycle.SpecRow;
import nu.kson.portfolio.domain.motorcycle.Sprite;
import nu.kson.portfolio.domain.motorcycle.Wheels;
import nu.kson.portfolio.support.InMemoryMotorcycleReader;
import nu.kson.portfolio.support.TestMotorcycles;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static nu.kson.portfolio.support.TestMotorcycles.motorcycle;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class MotorcycleControllerTest {

    private static final UUID IMAGE = UUID.fromString("00000000-0000-0000-0000-000000000001");
    private static final UUID ENTRY = UUID.fromString("00000000-0000-0000-0000-000000000002");

    private final InMemoryMotorcycleReader reader = new InMemoryMotorcycleReader();
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(new MotorcycleController(new MotorcycleService(reader)))
                .setControllerAdvice(new ApiExceptionHandler()).build();
    }

    private static LogEntry log(String title, int day) {
        return new LogEntry(UUID.randomUUID(), LocalDate.of(2026, 1, day), LogCategory.OTHER, title, "", "", "",
                List.of(), 0);
    }

    private void givenOneOfEverything() {
        TestMotorcycles m = motorcycle();
        m.spot(GarageSpot.LEFT_2).engineSound = EngineSound.FOUR;
        m.specs = List.of(new SpecRow("Motor", "Engine", "549 cc", ""));
        MotorcycleImage image = new MotorcycleImage(IMAGE, "/api/images/motorcycles/a.webp", 2000, 1500, "Hojen", "The bike", true);
        reader.add(m.withSlug("gs-550"), new Sprite("/sprites/mc/gs-550.png", new Lamp(82, 16, 3, 6),
                new Wheels(22, 50, 90, 51, 9)), List.of(image),
                new LogEntry(ENTRY, LocalDate.of(2026, 1, 2), LogCategory.ELECTRICAL, "Nytt elsystem", "New wiring",
                        "Text", "", List.of(new LogImage(image, LogImageRole.BEFORE)), 4));
    }

    @Test
    void theCardFollowsTheContract() throws Exception {
        givenOneOfEverything();
        mockMvc.perform(get("/api/motorcycles")).andExpect(status().isOk()).andExpect(content().json("""
                [{"slug":"gs-550","name":"Suzuki GS 550","modelYear":1978,"summary":"Café racer","summaryEn":"",
                  "status":"RIDING","acquiredYear":null,"soldYear":null,"garageSpot":"LEFT_2","engineSound":"FOUR","engineRecording":null,"fallbackShape":"NAKED",
                  "sprite":{"imageUrl":"/sprites/mc/gs-550.png","lamp":{"x":82,"y":16,"w":3,"h":6},
                  "wheels":{"rearX":22,"rearY":50,"frontX":90,"frontY":51,"radius":9}}}]
                """, JsonCompareMode.STRICT));
    }

    @Test
    void theDetailFollowsTheContract() throws Exception {
        givenOneOfEverything();
        String image = """
                {"id":"%s","imageUrl":"/api/images/motorcycles/a.webp","width":2000,"height":1500,
                 "alt":"Hojen","altEn":"The bike","cover":true,"visibility":"NORMAL"}""".formatted(IMAGE);
        mockMvc.perform(get("/api/motorcycles/gs-550")).andExpect(status().isOk()).andExpect(content().json("""
                {"slug":"gs-550","name":"Suzuki GS 550","modelYear":1978,"summary":"Café racer","summaryEn":"",
                 "status":"RIDING","acquiredYear":null,"soldYear":null,"garageSpot":"LEFT_2","engineSound":"FOUR","engineRecording":null,"fallbackShape":"NAKED",
                 "sprite":{"imageUrl":"/sprites/mc/gs-550.png","lamp":{"x":82,"y":16,"w":3,"h":6},
                  "wheels":{"rearX":22,"rearY":50,"frontX":90,"frontY":51,"radius":9}},
                 "description":"","descriptionEn":"","fuseBox":false,
                 "specs":[{"label":"Motor","labelEn":"Engine","value":"549 cc","valueEn":""}],
                 "images":[%s],
                 "log":[{"id":"%s","date":"2026-01-02","category":"ELECTRICAL","title":"Nytt elsystem",
                         "titleEn":"New wiring","body":"Text","bodyEn":"","version":4,
                         "images":[{"image":%s,"role":"BEFORE","thumbnail":false,"caption":"","captionEn":""}]}]}
                """.formatted(image, ENTRY, image), JsonCompareMode.STRICT));
    }

    @Test
    void spriteIsNullWithoutAPicture() throws Exception {
        reader.add(motorcycle().withSlug("no-sprite"));
        mockMvc.perform(get("/api/motorcycles"))
                .andExpect(jsonPath("$[0].sprite").hasJsonPath())
                .andExpect(jsonPath("$[0].sprite").isEmpty());
    }

    @Test
    void theLatestLogFollowsTheContract() throws Exception {
        givenOneOfEverything();
        mockMvc.perform(get("/api/motorcycle-log")).andExpect(status().isOk()).andExpect(content().json("""
                [{"id":"%s","date":"2026-01-02","title":"Nytt elsystem","titleEn":"New wiring",
                  "motorcycleSlug":"gs-550","motorcycleName":"Suzuki GS 550"}]
                """.formatted(ENTRY), JsonCompareMode.STRICT));
    }

    @Test
    void theLatestLogHasThreeEntriesUnlessMoreAreAskedFor() throws Exception {
        reader.add(motorcycle().withSlug("busy"), log("1", 1), log("2", 2), log("3", 3), log("4", 4));
        mockMvc.perform(get("/api/motorcycle-log")).andExpect(jsonPath("$.length()").value(3));
        mockMvc.perform(get("/api/motorcycle-log").param("limit", "4")).andExpect(jsonPath("$.length()").value(4));
    }

    @Test
    void unknownSlugIs404() throws Exception {
        mockMvc.perform(get("/api/motorcycles/unknown")).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.title").value("Not found"));
    }

    @Test
    void invalidSlugIs400() throws Exception {
        mockMvc.perform(get("/api/motorcycles/Bad_Slug")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("slug"));
    }
}
