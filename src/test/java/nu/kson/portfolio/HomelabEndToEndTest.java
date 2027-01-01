package nu.kson.portfolio;

import com.github.tomakehurst.wiremock.WireMockServer;
import nu.kson.portfolio.application.homelab.UptimeService;
import nu.kson.portfolio.application.homelab.port.in.GetNodeReadingsUseCase;
import nu.kson.portfolio.application.homelab.port.in.RecordUptimeUseCase;
import nu.kson.portfolio.application.homelab.port.out.MachineWriter;
import nu.kson.portfolio.application.homelab.port.out.MetricStore;
import nu.kson.portfolio.application.homelab.port.out.UptimeStore;
import nu.kson.portfolio.domain.homelab.HomelabSummary;
import nu.kson.portfolio.domain.homelab.NodeReadings;
import nu.kson.portfolio.domain.homelab.NodeStatus;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

import java.nio.charset.StandardCharsets;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import static com.github.tomakehurst.wiremock.client.WireMock.okJson;
import static com.github.tomakehurst.wiremock.client.WireMock.urlPathEqualTo;
import static com.github.tomakehurst.wiremock.core.WireMockConfiguration.options;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Machines from the database to what visitors get. WireMock is Glances, so this computer is an allowed network here. */
@SpringBootTest(properties = {
        "homelab.cache-ttl=0s",
        "homelab.machines.allowed-networks[0]=127.0.0.0/8",
        "homelab.home-assistant.base-url=http://localhost:1",
        "homelab.prometheus.base-url=http://localhost:1",
        "deploys.github.base-url=http://localhost:1",
        "weather.smhi.base-url=http://localhost:1"})
@Import(TestcontainersConfiguration.class)
class HomelabEndToEndTest {

    private static final Instant NOW = Instant.parse("2026-01-01T10:00:00Z");
    private static final String MOUNT = "/hemlig-disk";
    private static final String SENSOR = "hemlig-givare";

    private final MockMvc mockMvc;
    private final JdbcClient jdbc;
    private final RequestMappingHandlerMapping endpoints;
    private final GetNodeReadingsUseCase readings;
    private final RecordUptimeUseCase uptime;
    private final MachineWriter machines;
    private final UptimeStore uptimes;
    private final MetricStore metrics;
    private WireMockServer glances;

    @Autowired
    HomelabEndToEndTest(WebApplicationContext context, JdbcClient jdbc, GetNodeReadingsUseCase readings, RecordUptimeUseCase uptime,
                         MachineWriter machines, UptimeStore uptimes, MetricStore metrics) {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        this.jdbc = jdbc;
        this.readings = readings;
        this.uptime = uptime;
        this.machines = machines;
        this.uptimes = uptimes;
        this.metrics = metrics;
        this.endpoints = context.getBean("requestMappingHandlerMapping", RequestMappingHandlerMapping.class);
    }

    @BeforeEach
    void oneMachine() {
        glances = new WireMockServer(options().dynamicPort());
        glances.start();
        stub("quicklook", "{\"cpu\": 3.5, \"mem\": 40.8}");
        stub("load", "{\"min1\": 0.09}");
        stub("fs", "[{\"mnt_point\": \"" + MOUNT + "\", \"percent\": 13.2}]");
        stub("uptime", "\"7 days, 17:00:00\"");
        stub("sensors", "[{\"label\": \"" + SENSOR + "\", \"value\": 50}]");
        stub("containers", "[]");
        jdbc.sql("truncate machine").update();
        for (String table : List.of("uptime_sample", "node_metric_sample")) {
            jdbc.sql("delete from " + table + " where sampled_at = :at").param("at", Timestamp.from(NOW)).update();
        }
        add("homelab-pi5", glances.port(), false, 0);
    }

    @AfterEach
    void stopGlances() {
        glances.stop();
    }

    private void stub(String path, String json) {
        glances.stubFor(com.github.tomakehurst.wiremock.client.WireMock.get(urlPathEqualTo("/api/4/" + path)).willReturn(okJson(json)));
    }

    private void hide(String id) {
        jdbc.sql("update machine set visible = false where id = :id").param("id", id).update();
    }

    private void add(String id, int port, boolean maySleep, int position) {
        jdbc.sql("""
                        insert into machine (id, display_name, kind, address, port, disk_mount, temp_sensor, may_sleep, position)
                        values (:id, :id, 'PI', '127.0.0.1', :port, :mount, :sensor, :maySleep, :position)""")
                .param("id", id).param("port", port).param("mount", MOUNT).param("sensor", SENSOR)
                .param("maySleep", maySleep).param("position", position).update();
    }

    private ResultActions summary() throws Exception {
        return mockMvc.perform(get("/api/homelab/summary")).andExpect(status().isOk());
    }

    @Test
    void theMachineInTheDatabaseIsShownWithItsValues() throws Exception {
        summary().andExpect(jsonPath("$.nodes[0].id").value("homelab-pi5"))
                .andExpect(jsonPath("$.nodes[0].state").value("ONLINE"))
                .andExpect(jsonPath("$.nodes[0].diskPercent").value(13.2))
                .andExpect(jsonPath("$.nodes[0].tempC").value(50.0));
    }

    @Test
    void aChangeShowsInTheNextSummaryWithoutARestart() throws Exception {
        summary().andExpect(jsonPath("$.nodes[*].displayName", contains("homelab-pi5")));

        jdbc.sql("update machine set display_name = 'Nytt namn', position = 2").update();
        add("laptop", 1024, true, 1);

        summary().andExpect(jsonPath("$.nodes[*].displayName", contains("laptop", "Nytt namn")))
                .andExpect(jsonPath("$.nodes[*].state", contains("RESTING", "ONLINE")));
    }

    @Test
    void aRemovedMachineIsGoneInTheNextSummary() throws Exception {
        summary();
        jdbc.sql("delete from machine").update();
        summary().andExpect(jsonPath("$.nodes").isEmpty());
    }

    /** Every public GET there is, so an endpoint that is added later is covered too. */
    @Test
    void noPublicAnswerHasTheAddressPortDiskOrSensor() throws Exception {
        for (String path : publicPaths()) {
            assertThat(body(path)).as(path).doesNotContain("127.0.0.1", String.valueOf(glances.port()), MOUNT, SENSOR);
        }
    }

    @Test
    void noPublicAnswerHasAHiddenMachine() throws Exception {
        add("hemlig-maskin", glances.port(), false, 1);
        hide("hemlig-maskin");
        uptime.recordSample();
        assertThat(readings.getNodeReadings().nodes()).extracting(NodeStatus::id).containsExactly("homelab-pi5", "hemlig-maskin");
        assertThat(readings.getNodeReadings().nodes().getLast().metrics().cpuPercent()).isEqualTo(3.5);
        assertThat(jdbc.sql("select count(*) from uptime_sample where node_id = 'hemlig-maskin'").query(Integer.class).single())
                .isPositive();

        assertThat(jdbc.sql("select count(*) from node_metric_sample where node_id = 'hemlig-maskin'")
                .query(Integer.class).single()).isPositive();

        for (String path : publicPaths()) {
            assertThat(body(path)).as(path).doesNotContain("hemlig-maskin");
        }
    }

    @Test
    void theHistoryHasTheSampledValuesOfTheVisibleMachines() throws Exception {
        uptime.recordSample();

        mockMvc.perform(get("/api/homelab/history")).andExpect(status().isOk())
                .andExpect(jsonPath("$.nodes[*].id", contains("homelab-pi5")))
                .andExpect(jsonPath("$.nodes[0].points.length()").value(96))
                .andExpect(jsonPath("$.nodes[0].points[?(@.cpuPercent == 3.5)]").isNotEmpty());
    }

    @Test
    void aMachineIsGoneFromThePublicAnswersWhenItIsHidden() throws Exception {
        summary().andExpect(jsonPath("$.nodes.length()").value(1));
        hide("homelab-pi5");
        summary().andExpect(jsonPath("$.nodes").isEmpty());
    }

    /** The reading is cached, so it can be older than a machine that has been given the id of a removed one. */
    private void sampleAReadingFromAHiddenMachineAfterItsIdWasReused() {
        add("reused", glances.port(), false, 1);
        hide("reused");
        NodeReadings before = readings.getNodeReadings();
        assertThat(before.nodes().getLast().online()).isTrue();
        machines.delete("reused");
        add("reused", 1024, false, 1);

        new UptimeService(() -> HomelabSummary.offline(NOW), () -> before, uptimes, Clock.fixed(NOW, ZoneOffset.UTC), ZoneOffset.UTC,
                Duration.ofDays(90), 90, metrics, Duration.ofDays(7)).recordSample();
    }

    private List<String> sampledAtNow(String table) {
        return jdbc.sql("select node_id from " + table + " where sampled_at = :at and node_id in ('reused', 'homelab-pi5')")
                .param("at", Timestamp.from(NOW)).query(String.class).list();
    }

    @Test
    void theUptimeOfAHiddenMachineIsNeverSavedOnAVisibleOneWithTheSameId() {
        sampleAReadingFromAHiddenMachineAfterItsIdWasReused();

        assertThat(sampledAtNow("uptime_sample")).containsExactly("homelab-pi5");
    }

    @Test
    void theMetricsOfAHiddenMachineAreNeverSavedOnAVisibleOneWithTheSameId() {
        sampleAReadingFromAHiddenMachineAfterItsIdWasReused();

        assertThat(sampledAtNow("node_metric_sample")).containsExactly("homelab-pi5");
    }

    private List<String> publicPaths() {
        List<String> paths = endpoints.getHandlerMethods().keySet().stream()
                .filter(mapping -> mapping.getMethodsCondition().getMethods().contains(RequestMethod.GET))
                .flatMap(mapping -> mapping.getPatternValues().stream())
                .filter(path -> path.startsWith("/api/") && !path.startsWith("/api/admin") && !path.contains("{"))
                .sorted().toList();
        assertThat(paths).contains("/api/homelab/summary", "/api/homelab/uptime", "/api/homelab/history", "/api/deploys",
                "/api/deploys/calendar", "/api/site");

        return paths;
    }

    private String body(String path) throws Exception {
        return mockMvc.perform(request(HttpMethod.GET, path)).andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
    }
}
