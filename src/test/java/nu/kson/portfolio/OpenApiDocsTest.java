package nu.kson.portfolio;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
class OpenApiDocsTest {

    private final MockMvc mockMvc;

    @Autowired
    OpenApiDocsTest(WebApplicationContext context) {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    @Test
    void specContainsTheProjectAdminAndHomelabPaths() throws Exception {
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.info.title").value("kson portfolio-api"))
                .andExpect(jsonPath("$.paths['/api/projects']").exists())
                .andExpect(jsonPath("$.paths['/api/admin/projects/{slug}']").exists())
                .andExpect(jsonPath("$.paths['/api/homelab/summary']").exists());
    }

    @Test
    void projectResponseSchemaHasVersion() throws Exception {
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(jsonPath("$.components.schemas.ProjectResponse.properties.version").exists());
    }

    @Test
    void putDocumentsTheVersionConflict() throws Exception {
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(jsonPath("$.paths['/api/admin/projects/{slug}'].put.responses['409']").exists())
                .andExpect(jsonPath("$.paths['/api/admin/projects/{slug}'].put.tags", hasItem("Admin: Projects")));
    }

    @Test
    void swaggerUiRedirectsToTheUiPage() throws Exception {
        mockMvc.perform(get("/swagger-ui.html"))
                .andExpect(status().is3xxRedirection());
    }
}
