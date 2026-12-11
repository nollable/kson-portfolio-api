package nu.kson.portfolio.config;

import nu.kson.portfolio.TestcontainersConfiguration;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
class ImageServingTest {

    private static final byte[] IMAGE = {1, 2, 3, 4};

    @TempDir
    static Path dir;

    private final MockMvc mockMvc;

    @Autowired
    ImageServingTest(WebApplicationContext context) {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    @DynamicPropertySource
    static void imageDir(DynamicPropertyRegistry registry) {
        registry.add("app.images.dir", () -> dir.toString());
    }

    @BeforeAll
    static void writeImage() throws IOException {
        Files.createDirectories(dir.resolve("projects"));
        Files.write(dir.resolve("projects/test.webp"), IMAGE);
    }

    @Test
    void servesImageFromTheFolderWithCacheHeader() throws Exception {
        mockMvc.perform(get("/api/images/projects/test.webp"))
                .andExpect(status().isOk())
                .andExpect(content().bytes(IMAGE))
                .andExpect(header().string("Cache-Control", containsString("max-age=86400")))
                .andExpect(header().string("Cache-Control", containsString("public")));
    }

    @Test
    void missingImageIs404() throws Exception {
        mockMvc.perform(get("/api/images/projects/finns-inte.webp"))
                .andExpect(status().isNotFound());
    }
}
