package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.cv.CvService;
import nu.kson.portfolio.application.cv.port.out.CvStore;
import nu.kson.portfolio.domain.Language;
import nu.kson.portfolio.domain.cv.Cv;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.EnumMap;
import java.util.Map;
import java.util.Optional;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** The public download and the admin upload together, against the real service and an in-memory store. */
class CvControllerTest {

    private static final Instant NOW = Instant.parse("2026-12-12T20:00:00Z");
    private static final byte[] PDF = "%PDF-1.7 cv".getBytes(StandardCharsets.US_ASCII);

    private final Map<Language, Cv> saved = new EnumMap<>(Language.class);
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        CvStore store = new CvStore() {
            public void save(Language l, Cv cv) { saved.put(l, cv); }
            public Optional<Cv> load(Language l) { return Optional.ofNullable(saved.get(l)); }
            public Optional<Instant> updatedAt(Language l) { return load(l).map(Cv::updatedAt); }
            public void delete(Language l) { saved.remove(l); }
        };
        CvService service = new CvService(store, Clock.fixed(NOW, ZoneOffset.UTC), 1024);
        mockMvc = MockMvcBuilders.standaloneSetup(new CvController(service), new AdminCvController(service))
                .setControllerAdvice(new ApiExceptionHandler())
                .build();
    }

    private static org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder put(byte[] content) {
        var builder = multipart("/api/admin/cv").file(new MockMultipartFile("file", "cv.pdf", "application/pdf", content));
        builder.with(r -> { r.setMethod("PUT"); return r; });
        return builder;
    }

    @Test
    void withoutACvTheStatusSaysSoAndTheDownloadIs404() throws Exception {
        mockMvc.perform(get("/api/cv/status"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(false));
        mockMvc.perform(get("/api/cv")).andExpect(status().isNotFound());
    }

    @Test
    void anUploadedCvCanBeDownloadedAsAPdf() throws Exception {
        mockMvc.perform(put(PDF))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/cv/status"))
                .andExpect(jsonPath("$.available").value(true))
                .andExpect(jsonPath("$.updatedAt").value("2026-12-12T20:00:00Z"))
                .andExpect(jsonPath("$.updatedAtEn").isEmpty());

        mockMvc.perform(get("/api/cv"))
                .andExpect(status().isOk())
                .andExpect(content().contentType("application/pdf"))
                .andExpect(header().string("Content-Disposition", containsString("Andreas-Karlsson-CV.pdf")))
                .andExpect(content().bytes(PDF));
        mockMvc.perform(get("/api/cv/status")).andExpect(jsonPath("$.available").value(true));
    }

    @Test
    void aFileThatIsNotAPdfIsRejected() throws Exception {
        mockMvc.perform(put("<html>".getBytes(StandardCharsets.UTF_8)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("file"));
    }

    @Test
    void theEnglishCvIsUploadedAndServedWithLang() throws Exception {
        byte[] english = "%PDF-1.7 en".getBytes(StandardCharsets.US_ASCII);
        mockMvc.perform(put(PDF));
        mockMvc.perform(put(english).param("lang", "en")).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/cv?lang=en"))
                .andExpect(content().bytes(english))
                .andExpect(header().string("Content-Disposition", containsString("Andreas-Karlsson-CV-EN.pdf")));
        mockMvc.perform(get("/api/cv")).andExpect(content().bytes(PDF));
        mockMvc.perform(delete("/api/admin/cv?lang=en"));
        mockMvc.perform(get("/api/cv?lang=en"))
                .andExpect(content().bytes(PDF))
                .andExpect(header().string("Content-Disposition", containsString("Andreas-Karlsson-CV.pdf")));
    }

    @Test
    void deleteRemovesTheCv() throws Exception {
        mockMvc.perform(put(PDF));
        mockMvc.perform(delete("/api/admin/cv")).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/cv")).andExpect(status().isNotFound());
    }
}
