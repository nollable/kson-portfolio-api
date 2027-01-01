package nu.kson.portfolio;

import com.github.tomakehurst.wiremock.WireMockServer;
import nu.kson.portfolio.adapter.out.persistence.MachineJdbcAdapter;
import nu.kson.portfolio.application.homelab.MachineVersionConflictException;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.homelab.Machine;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static com.github.tomakehurst.wiremock.client.WireMock.okJson;
import static com.github.tomakehurst.wiremock.client.WireMock.urlPathEqualTo;
import static com.github.tomakehurst.wiremock.core.WireMockConfiguration.options;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The admin API down to Postgres and Glances. WireMock is Glances, so this computer is an allowed network here. */
@SpringBootTest(properties = {
        "homelab.cache-ttl=0s",
        "homelab.machines.allowed-networks[0]=127.0.0.0/8",
        "homelab.home-assistant.base-url=http://localhost:1",
        "homelab.prometheus.base-url=http://localhost:1"})
@Import(TestcontainersConfiguration.class)
class AdminMachineEndToEndTest {

    private final MockMvc mockMvc;
    private final JdbcClient jdbc;
    private final MachineJdbcAdapter store;
    private WireMockServer glances;

    @Autowired
    AdminMachineEndToEndTest(WebApplicationContext context, JdbcClient jdbc, MachineJdbcAdapter store) {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        this.jdbc = jdbc;
        this.store = store;
    }

    @BeforeEach
    void startGlances() {
        glances = new WireMockServer(options().dynamicPort());
        glances.start();
        stub("quicklook", "{\"cpu\": 3.5, \"mem\": 40.8}");
        stub("load", "{\"min1\": 0.09}");
        stub("fs", "[{\"mnt_point\": \"/\", \"size\": 32000000000, \"percent\": 13.2}]");
        stub("uptime", "\"7 days, 17:00:00\"");
        stub("sensors", "[{\"label\": \"cpu\", \"value\": 50, \"unit\": \"C\"}]");
        stub("containers", "[]");
        jdbc.sql("truncate machine, uptime_sample, node_metric_sample").update();
    }

    @AfterEach
    void stopGlances() {
        glances.stop();
        jdbc.sql("truncate machine, uptime_sample, node_metric_sample").update();
    }

    private void stub(String path, String json) {
        glances.stubFor(com.github.tomakehurst.wiremock.client.WireMock.get(urlPathEqualTo("/api/4/" + path)).willReturn(okJson(json)));
    }

    private String body(String name, String host, boolean visible, long version) {
        return """
                {"displayName":"%s","role":"Roll","roleEn":null,"kind":"PI","address":"%s","port":%d,"diskMount":"/",
                 "tempSensor":"cpu","maySleep":false,"visible":%b,"onMap":false,"tempWarn":65,"version":%d}
                """.formatted(name, host, glances.port(), visible, version);
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String body) throws Exception {
        return mockMvc.perform(request.contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions create(String name) throws Exception {
        return send(post("/api/admin/machines"), body(name, "127.0.0.1", true, 0));
    }

    private void giveHistory(String id) {
        jdbc.sql("insert into uptime_sample (node_id, sampled_at, online) values (:id, '2026-01-01T10:00:00Z', true)")
                .param("id", id).update();
        jdbc.sql("insert into node_metric_sample (node_id, sampled_at, cpu, mem) values (:id, '2026-01-01T10:00:00Z', 1, 2)")
                .param("id", id).update();
    }

    private List<String> historyOf(String table) {
        return jdbc.sql("select node_id from " + table + " order by node_id").query(String.class).list();
    }

    @Test
    void aHiddenMachineIsCreatedAndReadButNeverPublic() throws Exception {
        send(post("/api/admin/machines"), body("Hemlig", "127.0.0.1", false, 0)).andExpect(status().isCreated());

        mockMvc.perform(get("/api/admin/machines")).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value("hemlig"))
                .andExpect(jsonPath("$[0].status.state").value("ONLINE"))
                .andExpect(jsonPath("$[0].status.tempC").value(50.0));
        mockMvc.perform(get("/api/homelab/summary")).andExpect(jsonPath("$.nodes").isEmpty());
    }

    @Test
    void aChangeIsSavedAndAnOldVersionChangesNothing() throws Exception {
        create("Pi").andExpect(status().isCreated());

        send(put("/api/admin/machines/pi"), body("Nytt namn", "127.0.0.1", true, 0)).andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(1));
        Machine saved = store.all().getFirst();
        send(put("/api/admin/machines/pi"), body("För sent", "127.0.0.1", true, 0)).andExpect(status().isConflict());

        assertThat(saved.id()).isEqualTo("pi");
        assertThat(saved.displayName()).isEqualTo("Nytt namn");
        assertThat(store.all()).containsExactly(saved);
    }

    /** Two saves that both read version 0: the service let both through, so the database has to stop the second. */
    @Test
    void theDatabaseStopsAnOldVersionToo() throws Exception {
        create("Pi");
        Machine read = store.all().getFirst();
        store.update(read);

        assertThatThrownBy(() -> store.update(read)).isInstanceOf(MachineVersionConflictException.class);
        assertThat(store.all().getFirst().version()).isEqualTo(1);
    }

    @Test
    void theOrderIsSavedWithoutChangingTheVersions() throws Exception {
        create("A");
        create("B");
        create("C");

        send(put("/api/admin/machines/order"), "{\"ids\":[\"c\",\"a\",\"b\"]}").andExpect(status().isNoContent());

        mockMvc.perform(get("/api/admin/machines")).andExpect(jsonPath("$[*].id", contains("c", "a", "b")))
                .andExpect(jsonPath("$[*].position", contains(0, 1, 2)))
                .andExpect(jsonPath("$[*].version", contains(0, 0, 0)));
    }

    @Test
    void anOrderThatIsWrongChangesNothing() throws Exception {
        create("A");
        create("B");
        for (String ids : List.of("\"b\"", "\"b\",\"a\",\"x\"", "\"b\",\"b\"", "\"b\",\"a\",\"b\"")) {
            send(put("/api/admin/machines/order"), "{\"ids\":[" + ids + "]}").andExpect(status().isBadRequest());
        }
        assertThat(store.all()).extracting(Machine::id).containsExactly("a", "b");
    }

    /** The service compared with a list that has changed since. The rows that were already moved go back. */
    @Test
    void theDatabaseUndoesAnOrderForMachinesThatHaveChanged() throws Exception {
        create("A");
        create("B");
        for (List<String> ids : List.of(List.of("b", "a", "removed"), List.of("b"))) {
            assertThatThrownBy(() -> store.saveOrder(ids)).isInstanceOf(DomainValidationException.class);
        }
        assertThat(store.all()).extracting(Machine::position).containsExactly(0, 1);
        assertThat(store.all()).extracting(Machine::id).containsExactly("a", "b");
    }

    @Test
    void theHistoryGoesWithTheMachineAndOthersKeepTheirs() throws Exception {
        create("Gone");
        create("Kept");
        giveHistory("gone");
        giveHistory("kept");

        mockMvc.perform(delete("/api/admin/machines/gone")).andExpect(status().isNoContent());

        assertThat(store.all()).extracting(Machine::id).containsExactly("kept");
        assertThat(historyOf("uptime_sample")).containsExactly("kept");
        assertThat(historyOf("node_metric_sample")).containsExactly("kept");
    }

    /** The last of the three deletes fails, since its table has another name for a moment. */
    @Test
    void nothingIsRemovedWhenTheHistoryCannotBe() throws Exception {
        create("Pi");
        giveHistory("pi");
        jdbc.sql("alter table node_metric_sample rename to renamed_sample").update();
        try {
            assertThatThrownBy(() -> store.delete("pi")).isInstanceOf(RuntimeException.class);
        } finally {
            jdbc.sql("alter table renamed_sample rename to node_metric_sample").update();
        }
        assertThat(store.all()).extracting(Machine::id).containsExactly("pi");
        assertThat(historyOf("uptime_sample")).containsExactly("pi");
    }

    @Test
    void machinesAddedAtTheSameTimeGetTheirOwnIdsAndNeverPassTheLimit() throws Exception {
        for (int i = 0; i < 10; i++) {
            create("Pi").andExpect(status().isCreated());
        }
        List<Integer> statuses = new ArrayList<>();
        try (ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor()) {
            List<Future<Integer>> futures = new ArrayList<>();
            for (int i = 0; i < 5; i++) {
                futures.add(executor.submit(() -> create("Pi").andReturn().getResponse().getStatus()));
            }
            for (Future<Integer> future : futures) {
                statuses.add(future.get());
            }
        }
        assertThat(statuses).containsExactlyInAnyOrder(201, 201, 400, 400, 400);
        assertThat(store.all()).hasSize(12).extracting(Machine::position).doesNotHaveDuplicates();
    }

    @Test
    void theTestAnswersWithWhatTheMachineHas() throws Exception {
        send(post("/api/admin/machines/test"), "{\"address\":\"127.0.0.1\",\"port\":" + glances.port() + "}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.metrics.cpuPercent").value(3.5))
                .andExpect(jsonPath("$.disks[0].mount").value("/"))
                .andExpect(jsonPath("$.sensors[0].label").value("cpu"));
        assertThat(store.all()).isEmpty();
    }

    @Test
    void anAddressThatIsNotAllowedIsNeitherSavedNorCalled() throws Exception {
        create("Pi");
        glances.resetRequests();
        String test = "{\"address\":\"192.0.2.50\",\"port\":" + glances.port() + "}";

        send(post("/api/admin/machines/test"), test).andExpect(status().isBadRequest());
        send(post("/api/admin/machines"), body("Ny", "192.0.2.50", true, 0)).andExpect(status().isBadRequest());
        send(put("/api/admin/machines/pi"), body("Pi", "192.0.2.50", true, 0)).andExpect(status().isBadRequest());

        assertThat(glances.getAllServeEvents()).isEmpty();
        assertThat(store.all()).extracting(machine -> machine.address().host()).containsExactly("127.0.0.1");
    }
}
