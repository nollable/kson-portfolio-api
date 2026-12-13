package nu.kson.portfolio;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import javax.sql.DataSource;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The contact form from HTTP to Postgres. Mail is not configured in tests, so messages are only stored.
 * The rate limiter is one bean for the whole context, so every test uses its own IP.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class ContactEndToEndTest {

    private final WebApplicationContext context;
    private final JdbcClient jdbc;
    private MockMvc mockMvc;

    @Autowired
    ContactEndToEndTest(WebApplicationContext context, DataSource dataSource) {
        this.context = context;
        this.jdbc = JdbcClient.create(dataSource);
    }

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    private static String body(String subject, String website) {
        return """
                {"name":"Anna","email":"anna@example.com","subject":"%s","message":"Hej!","website":"%s"}
                """.formatted(subject, website);
    }

    private long countWithSubject(String subject) {
        return jdbc.sql("select count(*) from contact_message where subject = :s").param("s", subject)
                .query(Long.class).single();
    }

    private static final AtomicInteger NEXT_IP = new AtomicInteger(1);

    private static String uniqueIp() {
        return "198.18.0." + NEXT_IP.getAndIncrement();
    }

    @Test
    void aValidMessageIsStored() throws Exception {
        String subject = "e2e " + UUID.randomUUID();
        mockMvc.perform(post("/api/contact").contentType(MediaType.APPLICATION_JSON).content(body(subject, ""))
                        .header("CF-Connecting-IP", uniqueIp()))
                .andExpect(status().isNoContent());
        assertThat(countWithSubject(subject)).isEqualTo(1);
    }

    @Test
    void aFilledHoneypotGives204ButStoresNothing() throws Exception {
        String subject = "e2e " + UUID.randomUUID();
        mockMvc.perform(post("/api/contact").contentType(MediaType.APPLICATION_JSON).content(body(subject, "http://spam"))
                        .header("CF-Connecting-IP", uniqueIp()))
                .andExpect(status().isNoContent());
        assertThat(countWithSubject(subject)).isZero();
    }

    @Test
    void anInvalidEmailGives400() throws Exception {
        mockMvc.perform(post("/api/contact").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Anna","email":"nej","subject":"Hej","message":"Hej!"}
                                """)
                        .header("CF-Connecting-IP", uniqueIp()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("email"));
    }

    @Test
    void theFourthMessageWithinAnHourGives429() throws Exception {
        String ip = uniqueIp();
        for (int i = 0; i < 3; i++) {
            mockMvc.perform(post("/api/contact").contentType(MediaType.APPLICATION_JSON)
                            .content(body("e2e " + UUID.randomUUID(), "")).header("CF-Connecting-IP", ip))
                    .andExpect(status().isNoContent());
        }
        mockMvc.perform(post("/api/contact").contentType(MediaType.APPLICATION_JSON)
                        .content(body("e2e " + UUID.randomUUID(), "")).header("CF-Connecting-IP", ip))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"));
    }
}
