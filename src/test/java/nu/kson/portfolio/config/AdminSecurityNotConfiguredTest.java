package nu.kson.portfolio.config;

import jakarta.servlet.Filter;
import nu.kson.portfolio.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** A forgotten .env must lock admin, not open it, and must not take the site down. */
@SpringBootTest(properties = {"admin.access.enabled=true", "admin.access.team-url=", "admin.access.audiences="})
@Import(TestcontainersConfiguration.class)
class AdminSecurityNotConfiguredTest {

    private final MockMvc mockMvc;

    @Autowired
    AdminSecurityNotConfiguredTest(WebApplicationContext context,
                                   @Qualifier("springSecurityFilterChain") Filter security) {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
    }

    @Test
    void deniesAdmin() throws Exception {
        mockMvc.perform(get("/api/admin/projects")).andExpect(status().isForbidden());
    }

    @Test
    void keepsThePublicSiteUp() throws Exception {
        mockMvc.perform(get("/api/projects")).andExpect(status().isOk());
    }
}
