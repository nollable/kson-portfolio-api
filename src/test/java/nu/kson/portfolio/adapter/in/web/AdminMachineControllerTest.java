package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.homelab.MachineAdminService;
import nu.kson.portfolio.domain.homelab.AllowedNetworks;
import nu.kson.portfolio.domain.homelab.MachineTestResult;
import nu.kson.portfolio.domain.homelab.NodeReadings;
import nu.kson.portfolio.domain.homelab.NodeStatus;
import nu.kson.portfolio.support.FakeNodeReader;
import nu.kson.portfolio.support.InMemoryMachineStore;
import nu.kson.portfolio.support.TestMachines;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.http.MediaType;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AdminMachineControllerTest {

    private static final String BODY = """
            {"displayName":"Ny maskin","role":"Roll","roleEn":"Role","kind":"LAPTOP","address":"192.0.2.50","port":61300,
             "diskMount":"/","tempSensor":"cpu_thermal 0","maySleep":true,"visible":false,"onMap":false,"tempWarn":80,"version":0}
            """;

    private final InMemoryMachineStore store = new InMemoryMachineStore();
    private NodeReadings readings = new NodeReadings(List.of(), false);
    private MachineTestResult testResult = MachineTestResult.Failed.UNREACHABLE;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        MachineAdminService service = new MachineAdminService(store, store, address -> testResult,
                AllowedNetworks.parse(List.of("192.0.2.0/24")));
        mockMvc = MockMvcBuilders.standaloneSetup(new AdminMachineController(service, () -> readings))
                .setControllerAdvice(new ApiExceptionHandler()).build();
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String body) throws Exception {
        return mockMvc.perform(request.contentType(MediaType.APPLICATION_JSON).content(body));
    }

    @Test
    void aHiddenMachineIsListedWithItsStatus() throws Exception {
        store.machines.add(TestMachines.hidden("secret"));
        readings = new NodeReadings(List.of(NodeStatus.answering(TestMachines.hidden("secret"), FakeNodeReader.METRICS,
                Instant.parse("2026-01-01T10:00:00Z"))), false);

        mockMvc.perform(get("/api/admin/machines")).andExpect(status().isOk()).andExpect(content().json("""
                [{"id":"secret","displayName":"Name secret","role":"Role secret","roleEn":null,"kind":"PI",
                  "address":"192.0.2.30","port":61208,"diskMount":"/etc/hostname","tempSensor":"cpu_thermal 0",
                  "maySleep":false,"visible":false,"onMap":true,"tempWarn":65,"position":0,"version":0,
                  "status":{"state":"ONLINE","cpuPercent":3.5,"memPercent":40.8,"diskPercent":13.2,"tempC":50.0,"load1":0.09,
                            "uptime":"7d 17h","containersRunning":5,"lastSeen":"2026-01-01T10:00:00Z"}}]
                """, JsonCompareMode.STRICT));
    }

    /** The readings are cached, so for a moment they are from the removed one. */
    @Test
    void aNewMachineDoesNotGetTheStatusOfARemovedOneWithTheSameId() throws Exception {
        store.machines.add(TestMachines.saved(TestMachines.machine("pi"), 2));
        readings = new NodeReadings(List.of(NodeStatus.answering(TestMachines.saved(TestMachines.hidden("pi"), 1),
                FakeNodeReader.METRICS, Instant.parse("2026-01-01T10:00:00Z"))), false);

        mockMvc.perform(get("/api/admin/machines")).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value("pi"))
                .andExpect(jsonPath("$[0].status").value((Object) null));
    }

    @Test
    void theStatusIsNullUntilTheMachineHasBeenRead() throws Exception {
        store.machines.add(TestMachines.machine("pi"));
        mockMvc.perform(get("/api/admin/machines/pi")).andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("pi"))
                .andExpect(jsonPath("$.status").value((Object) null));
    }

    @Test
    void createAnswersWithTheMachineAndWhereItIs() throws Exception {
        send(post("/api/admin/machines"), BODY).andExpect(status().isCreated())
                .andExpect(header().string("Location", "/api/admin/machines/ny-maskin"))
                .andExpect(content().json("""
                        {"id":"ny-maskin","displayName":"Ny maskin","role":"Roll","roleEn":"Role","kind":"LAPTOP",
                         "address":"192.0.2.50","port":61300,"diskMount":"/","tempSensor":"cpu_thermal 0","maySleep":true,
                         "visible":false,"onMap":false,"tempWarn":80,"position":0,"version":0,"status":null}
                        """, JsonCompareMode.STRICT));
    }

    /** The readings can be older than the machine, and then the values are from a removed one with the same name. */
    @Test
    void aNewMachineNeverGetsTheStatusOfARemovedOne() throws Exception {
        readings = new NodeReadings(List.of(FakeNodeReader.onlineNode("ny-maskin", Instant.parse("2026-01-01T10:00:00Z"))), false);
        send(post("/api/admin/machines"), BODY).andExpect(jsonPath("$.status").value((Object) null));
    }

    @Test
    void thePortAndTheTemperatureHaveStandardValues() throws Exception {
        send(post("/api/admin/machines"), BODY.replace("61300", "null").replace("80", "null")).andExpect(status().isCreated())
                .andExpect(jsonPath("$.port").value(61208))
                .andExpect(jsonPath("$.tempWarn").value(65));
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "\"Ny maskin\"   | \" \"              | displayName",
            "\"LAPTOP\"      | \"TOASTER\"        | kind",
            "\"LAPTOP\"      | null               | kind",
            "\"192.0.2.50\"  | null               | address",
            "\"192.0.2.50\"  | \"127.0.0.1\"      | address",
            "\"192.0.2.50\"  | \"http://192.0.2.50\" | address",
            "61300           | 80                 | port",
            "\"tempWarn\":80 | \"tempWarn\":101   | tempWarn",
            "\"visible\":false  | \"visible\":null  | visible",
            "\"maySleep\":true  | \"maySleep\":null | maySleep",
            "\"onMap\":false    | \"onMap\":null    | onMap"})
    void aMistakeNamesTheField(String correct, String mistake, String field) throws Exception {
        send(post("/api/admin/machines"), BODY.replace(correct, mistake)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value(field));
        assertThat(store.machines).isEmpty();
    }

    @Test
    void theThirteenthMachineIsRefusedWithAClearError() throws Exception {
        for (int i = 0; i < 12; i++) {
            send(post("/api/admin/machines"), BODY).andExpect(status().isCreated());
        }
        send(post("/api/admin/machines"), BODY).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("machines"))
                .andExpect(jsonPath("$.detail").value("There can be at most 12 machines. Remove one first"));
    }

    @Test
    void updateAnswersWithTheNewVersionAndTheSameId() throws Exception {
        store.machines.add(TestMachines.machine("pi"));
        send(put("/api/admin/machines/pi"), BODY).andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("pi"))
                .andExpect(jsonPath("$.displayName").value("Ny maskin"))
                .andExpect(jsonPath("$.version").value(1));
    }

    @Test
    void anOldVersionIsAConflict() throws Exception {
        store.machines.add(TestMachines.machine("pi"));
        send(put("/api/admin/machines/pi"), BODY).andExpect(status().isOk());
        send(put("/api/admin/machines/pi"), BODY.replace("Ny maskin", "För sent")).andExpect(status().isConflict())
                .andExpect(jsonPath("$.currentVersion").value(1));
        assertThat(store.machines.getFirst().displayName()).isEqualTo("Ny maskin");
    }

    @Test
    void updateNeedsAVersion() throws Exception {
        store.machines.add(TestMachines.machine("pi"));
        send(put("/api/admin/machines/pi"), BODY.replace("\"version\":0", "\"version\":null"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("version"));
    }

    @Test
    void anUnknownMachineIsNotFound() throws Exception {
        mockMvc.perform(get("/api/admin/machines/x")).andExpect(status().isNotFound());
        send(put("/api/admin/machines/x"), BODY).andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/admin/machines/x")).andExpect(status().isNotFound());
    }

    @Test
    void deletes() throws Exception {
        store.machines.add(TestMachines.machine("pi"));
        mockMvc.perform(delete("/api/admin/machines/pi")).andExpect(status().isNoContent());
        assertThat(store.machines).isEmpty();
    }

    @Test
    void theOrderHasItsOwnAddress() throws Exception {
        store.machines.addAll(List.of(TestMachines.machine("a"), TestMachines.hidden("b")));
        send(put("/api/admin/machines/order"), """
                {"ids":["b","a"]}
                """).andExpect(status().isNoContent());
        assertThat(store.savedOrder).containsExactly("b", "a");
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {"{\"ids\":[\"a\"]}", "{\"ids\":[\"a\",null]}", "{\"ids\":null}", "{}"})
    void anOrderThatIsNotCompleteIsRefused(String body) throws Exception {
        store.machines.addAll(List.of(TestMachines.machine("a"), TestMachines.hidden("b")));
        send(put("/api/admin/machines/order"), body).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("ids"));
    }

    @Test
    void aTestThatWorksHasWhatCanBeChosen() throws Exception {
        testResult = new MachineTestResult.Answered(FakeNodeReader.METRICS,
                List.of(new MachineTestResult.Disk("/", 32_000_000_000L, 41.0)),
                List.of(new MachineTestResult.Sensor("cpu_thermal 0", 44.0)));
        send(post("/api/admin/machines/test"), """
                {"address":"192.0.2.50","port":null}
                """).andExpect(status().isOk()).andExpect(content().json("""
                {"error":null,
                 "metrics":{"cpuPercent":3.5,"memPercent":40.8,"load1":0.09,"uptime":"7d 17h","containersRunning":5},
                 "disks":[{"mount":"/","sizeBytes":32000000000,"usedPercent":41.0}],
                 "sensors":[{"label":"cpu_thermal 0","tempC":44.0}]}
                """, JsonCompareMode.STRICT));
    }

    @ParameterizedTest
    @EnumSource(MachineTestResult.Failed.class)
    void aTestThatFailsOnlyHasTheCode(MachineTestResult.Failed failed) throws Exception {
        testResult = failed;
        send(post("/api/admin/machines/test"), """
                {"address":"192.0.2.50","port":61208}
                """).andExpect(status().isOk()).andExpect(content().json("""
                {"error":"%s","metrics":null,"disks":null,"sensors":null}
                """.formatted(failed), JsonCompareMode.STRICT));
    }

    @Test
    void testingAnAddressThatIsNotAllowedIsAValidationError() throws Exception {
        send(post("/api/admin/machines/test"), """
                {"address":"169.254.1.1","port":61208}
                """).andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("address"));
    }
}
