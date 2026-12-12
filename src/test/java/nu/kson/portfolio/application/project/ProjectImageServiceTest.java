package nu.kson.portfolio.application.project;

import nu.kson.portfolio.domain.DomainValidationException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ProjectImageServiceTest {

    private static final UUID ID = UUID.fromString("00000000-0000-0000-0000-000000000001");
    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3};

    private final Map<String, byte[]> saved = new HashMap<>();
    private ProjectImageService service;

    @BeforeEach
    void setUp() {
        service = new ProjectImageService(saved::put, () -> ID, 100, "/api/images/projects");
    }

    @Test
    void savesUnderARandomNameWithTheRightExtension() {
        String url = service.uploadImage(PNG);

        assertThat(url).isEqualTo("/api/images/projects/" + ID + ".png");
        assertThat(saved).containsOnlyKeys(ID + ".png");
        assertThat(saved.get(ID + ".png")).isEqualTo(PNG);
    }

    @Test
    void rejectsAnEmptyFile() {
        assertThatThrownBy(() -> service.uploadImage(new byte[0]))
                .isInstanceOf(DomainValidationException.class)
                .hasMessage("The file is empty")
                .extracting("field").isEqualTo("file");
        assertThat(saved).isEmpty();
    }

    @Test
    void rejectsAFileOverTheLimit() {
        byte[] big = new byte[101];
        System.arraycopy(PNG, 0, big, 0, PNG.length);

        assertThatThrownBy(() -> service.uploadImage(big))
                .isInstanceOf(DomainValidationException.class)
                .extracting("field").isEqualTo("file");
        assertThat(saved).isEmpty();
    }

    @Test
    void rejectsAFileThatIsNotAnImage() {
        assertThatThrownBy(() -> service.uploadImage("<script>alert(1)</script>".getBytes(StandardCharsets.UTF_8)))
                .isInstanceOf(DomainValidationException.class)
                .hasMessage("Only PNG, JPEG, WebP and GIF images are allowed");
        assertThat(saved).isEmpty();
    }
}
