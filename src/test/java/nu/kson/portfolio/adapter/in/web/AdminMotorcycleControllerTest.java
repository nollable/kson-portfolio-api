package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.motorcycle.MotorcycleAdminService;
import nu.kson.portfolio.domain.motorcycle.GarageMotorcycle;
import nu.kson.portfolio.domain.motorcycle.GarageSpot;
import nu.kson.portfolio.domain.motorcycle.LogCategory;
import nu.kson.portfolio.domain.motorcycle.LogEntry;
import nu.kson.portfolio.domain.motorcycle.MotorcycleProfile;
import nu.kson.portfolio.domain.motorcycle.Sprite;
import nu.kson.portfolio.domain.project.Slug;
import nu.kson.portfolio.support.InMemoryMotorcycleStore;
import nu.kson.portfolio.support.TestMotorcycles;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.http.MediaType;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static nu.kson.portfolio.support.InMemoryMotorcycleStore.withVersion;
import static nu.kson.portfolio.support.TestMotorcycles.motorcycle;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AdminMotorcycleControllerTest {

    private static final UUID ENTRY = UUID.fromString("00000000-0000-0000-0000-000000000001");
    private static final String BODY = """
            {"slug":"new-bike","name":"KTM 690 SMC","modelYear":2010,"summary":"Orange","summaryEn":"Also orange",
             "description":"Text","descriptionEn":"Text too","status":"SOLD","hidden":true,"acquiredYear":2015,
             "soldYear":2019,"garageSpot":null,"engineSound":"SINGLE","fuseBox":true,
             "specs":[{"label":"Motor","labelEn":"Engine","value":"654 cc","valueEn":""}],
             "fallbackShape":"SPORT","version":0}
            """;

    private InMemoryMotorcycleStore store;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        store = new InMemoryMotorcycleStore();
        MotorcycleAdminService service = new MotorcycleAdminService(store, store, null, "/api/images/motorcycles/",
                Clock.fixed(TestMotorcycles.NOW, ZoneOffset.UTC), UUID::randomUUID);
        mockMvc = MockMvcBuilders.standaloneSetup(new AdminMotorcycleController(service))
                .setControllerAdvice(new ApiExceptionHandler()).build();
    }

    private void givenHiddenMotorcycle() {
        store.add(new MotorcycleProfile(new GarageMotorcycle(withVersion(motorcycle().hidden().sortOrder(3).withSlug("gs-550"), 0),
                new Sprite("/sprites/mc/gs-550.png", null, null)), List.of(), List.of(new LogEntry(ENTRY,
                LocalDate.parse("2026-01-02"), LogCategory.ENGINE, "Kolvar", "", "", "", List.of(), 0))));
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String body) throws Exception {
        return mockMvc.perform(request.contentType(MediaType.APPLICATION_JSON).content(body));
    }

    @Test
    void theListFollowsTheContractWithHiddenOnesIncluded() throws Exception {
        givenHiddenMotorcycle();
        mockMvc.perform(get("/api/admin/motorcycles")).andExpect(status().isOk()).andExpect(content().json("""
                [{"slug":"gs-550","name":"Suzuki GS 550","modelYear":1978,"summary":"Café racer","summaryEn":"",
                  "status":"RIDING","acquiredYear":null,"soldYear":null,"garageSpot":null,"engineSound":"NONE","engineRecording":null,"fallbackShape":"NAKED",
                  "sprite":{"imageUrl":"/sprites/mc/gs-550.png","lamp":null,"wheels":null},
                  "description":"","descriptionEn":"","fuseBox":false,"specs":[],"images":[],
                  "log":[{"id":"%s","date":"2026-01-02","category":"ENGINE","title":"Kolvar","titleEn":"","body":"",
                          "bodyEn":"","images":[],"version":0}],
                  "hidden":true,"sortOrder":3,"version":0,
                  "createdAt":"2026-01-01T10:00:00Z","updatedAt":"2026-01-01T10:00:00Z"}]
                """.formatted(ENTRY), JsonCompareMode.STRICT));
    }

    @Test
    void getReturnsAHiddenMotorcycle() throws Exception {
        givenHiddenMotorcycle();
        mockMvc.perform(get("/api/admin/motorcycles/gs-550")).andExpect(status().isOk())
                .andExpect(jsonPath("$.hidden").value(true));
    }

    @Test
    void getUnknownSlugIs404() throws Exception {
        mockMvc.perform(get("/api/admin/motorcycles/unknown")).andExpect(status().isNotFound());
    }

    @Test
    void postCreatesWithLocationAndEveryField() throws Exception {
        send(post("/api/admin/motorcycles"), BODY).andExpect(status().isCreated())
                .andExpect(header().string("Location", "/api/admin/motorcycles/new-bike"))
                .andExpect(content().json("""
                        {"slug":"new-bike","name":"KTM 690 SMC","modelYear":2010,"summary":"Orange",
                         "summaryEn":"Also orange","description":"Text","descriptionEn":"Text too","status":"SOLD",
                         "hidden":true,"acquiredYear":2015,"soldYear":2019,"garageSpot":null,"engineSound":"SINGLE",
                         "fuseBox":true,
                         "specs":[{"label":"Motor","labelEn":"Engine","value":"654 cc","valueEn":""}],
                         "fallbackShape":"SPORT","sprite":null,"images":[],"log":[],"version":0,"sortOrder":0}"""));
    }

    @Test
    void postWithATakenSlugIs409() throws Exception {
        send(post("/api/admin/motorcycles"), BODY);
        send(post("/api/admin/motorcycles"), BODY).andExpect(status().isConflict());
    }

    @Test
    void putSavesAndIncrementsTheVersion() throws Exception {
        givenHiddenMotorcycle();
        send(put("/api/admin/motorcycles/gs-550"), BODY).andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("KTM 690 SMC"))
                .andExpect(jsonPath("$.version").value(1));
    }

    @Test
    void putSavesTheSpotOfAPlannedMotorcycle() throws Exception {
        givenHiddenMotorcycle();
        String planned = BODY.replace("\"SOLD\"", "\"PLANNED\"").replace("\"soldYear\":2019", "\"soldYear\":null")
                .replace("\"garageSpot\":null", "\"garageSpot\":\"LIFT\"");
        send(put("/api/admin/motorcycles/gs-550"), planned).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PLANNED"))
                .andExpect(jsonPath("$.garageSpot").value("LIFT"));
    }

    @Test
    void putNeverChangesTheSlug() throws Exception {
        givenHiddenMotorcycle();
        send(put("/api/admin/motorcycles/gs-550"), BODY).andExpect(jsonPath("$.slug").value("gs-550"));
        assertThat(store.findBySlug(Slug.of("new-bike"))).isEmpty();
    }

    @Test
    void putWithAnOldVersionIs409AndChangesNothing() throws Exception {
        givenHiddenMotorcycle();
        send(put("/api/admin/motorcycles/gs-550"), BODY);

        send(put("/api/admin/motorcycles/gs-550"), BODY.replace("Orange", "Overwritten"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.title").value("Version conflict"))
                .andExpect(jsonPath("$.currentVersion").value(1));
        mockMvc.perform(get("/api/admin/motorcycles/gs-550")).andExpect(jsonPath("$.summary").value("Orange"))
                .andExpect(jsonPath("$.version").value(1));
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            "version":0             | "version":null           | version
            "hidden":true           | "hidden":null            | hidden
            "garageSpot":null       | "garageSpot":"ROOF"      | garageSpot
            "engineSound":"SINGLE"  | "engineSound":null       | engineSound
            "engineSound":"SINGLE"  | "engineSound":"BOXER"    | engineSound
            "fuseBox":true          | "fuseBox":null           | fuseBox
            "name":"KTM 690 SMC"    | "name":" "               | name
            "status":"SOLD"         | "status":"STOLEN"        | status
            "status":"SOLD"         | "status":"RIDING"        | soldYear
            "fallbackShape":"SPORT" | "fallbackShape":null     | fallbackShape
            "specs":[               | "specs":[null,           | specs
            "label":"Motor"         | "label":null             | specs
            "modelYear":2010        | "modelYear":2028         | modelYear
            """, quoteCharacter = '`')
    void putNamesTheFieldThatIsWrong(String valid, String invalid, String field) throws Exception {
        givenHiddenMotorcycle();
        assertThat(BODY).contains(valid);
        send(put("/api/admin/motorcycles/gs-550"), BODY.replace(valid, invalid)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value(field));
    }

    @Test
    void deleteIs204AndThen404() throws Exception {
        givenHiddenMotorcycle();
        mockMvc.perform(delete("/api/admin/motorcycles/gs-550")).andExpect(status().isNoContent());
        mockMvc.perform(delete("/api/admin/motorcycles/gs-550")).andExpect(status().isNotFound());
    }

    @Test
    void theOrderIsSaved() throws Exception {
        givenHiddenMotorcycle();
        send(put("/api/admin/motorcycle-order"), """
                {"slugs":["gs-550"]}""").andExpect(status().isNoContent());
        assertThat(store.savedOrder).containsExactly(Slug.of("gs-550"));
    }

    @Test
    void anOrderWithAnUnknownSlugIs400() throws Exception {
        givenHiddenMotorcycle();
        send(put("/api/admin/motorcycle-order"), """
                {"slugs":["gs-550","unknown"]}""").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("slugs"));
        assertThat(store.savedOrder).isNull();
    }

    @Test
    void theFloorIsSaved() throws Exception {
        givenHiddenMotorcycle();
        send(put("/api/admin/motorcycle-spots"), """
                {"spots":{"LEFT_2":"gs-550"}}""").andExpect(status().isNoContent());
        assertThat(store.savedSpots).containsExactly(Map.entry(GarageSpot.LEFT_2, Slug.of("gs-550")));
    }

    /** An unknown motorcycle, an unknown spot, and no floor at all. */
    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {"{\"spots\":{\"LEFT_2\":\"unknown\"}} | spots",
            "{\"spots\":{\"ROOF\":\"gs-550\"}} | spots", "{} | spots"})
    void aFloorThatIsNotValidIs400(String body, String field) throws Exception {
        givenHiddenMotorcycle();
        send(put("/api/admin/motorcycle-spots"), body).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value(field));
        assertThat(store.savedSpots).isNull();
    }
}
