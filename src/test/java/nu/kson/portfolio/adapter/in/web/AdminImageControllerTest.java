package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.project.ProjectImageService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class AdminImageControllerTest {

    private static final UUID ID = UUID.fromString("00000000-0000-0000-0000-000000000002");
    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 1, 2};

    private final Map<String, byte[]> saved = new HashMap<>();
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        ProjectImageService service = new ProjectImageService(saved::put, () -> ID, 1024, "/api/images/projects/");
        mockMvc = MockMvcBuilders.standaloneSetup(new AdminImageController(service))
                .setControllerAdvice(new ApiExceptionHandler())
                .build();
    }

    @Test
    void uploadReturns201WithThePath() throws Exception {
        mockMvc.perform(multipart("/api/admin/images").file(new MockMultipartFile("file", "me.jpeg", "image/jpeg", JPEG)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.imageUrl").value("/api/images/projects/" + ID + ".jpg"));
        assertThat(saved).containsKey(ID + ".jpg");
    }

    @Test
    void fakeImageReturns400WithTheField() throws Exception {
        mockMvc.perform(multipart("/api/admin/images")
                        .file(new MockMultipartFile("file", "x.png", "image/png", "not an image".getBytes())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("file"));
        assertThat(saved).isEmpty();
    }

    @Test
    void missingFileReturns400() throws Exception {
        mockMvc.perform(multipart("/api/admin/images"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("file"));
    }
}
