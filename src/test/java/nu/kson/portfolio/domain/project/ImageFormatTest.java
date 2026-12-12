package nu.kson.portfolio.domain.project;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;

class ImageFormatTest {

    static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0};
    static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0};
    static final byte[] WEBP = {'R', 'I', 'F', 'F', 1, 2, 3, 4, 'W', 'E', 'B', 'P', 'V', 'P', '8'};
    static final byte[] GIF = "GIF89a....".getBytes(StandardCharsets.US_ASCII);

    @Test
    void recognisesEachFormatByItsFirstBytes() {
        assertThat(ImageFormat.detect(PNG)).contains(ImageFormat.PNG);
        assertThat(ImageFormat.detect(JPEG)).contains(ImageFormat.JPEG);
        assertThat(ImageFormat.detect(WEBP)).contains(ImageFormat.WEBP);
        assertThat(ImageFormat.detect(GIF)).contains(ImageFormat.GIF);
    }

    @Test
    void rejectsOtherFiles() {
        assertThat(ImageFormat.detect("<svg xmlns=...>".getBytes(StandardCharsets.UTF_8))).isEmpty();
        assertThat(ImageFormat.detect("%PDF-1.7".getBytes(StandardCharsets.US_ASCII))).isEmpty();
        assertThat(ImageFormat.detect(new byte[]{'R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'A', 'V', 'E'})).isEmpty();
    }

    @Test
    void rejectsTooShortOrNullContent() {
        assertThat(ImageFormat.detect(new byte[]{(byte) 0x89, 'P'})).isEmpty();
        assertThat(ImageFormat.detect(new byte[0])).isEmpty();
        assertThat(ImageFormat.detect(null)).isEmpty();
    }

    @Test
    void jpegUsesTheShortExtension() {
        assertThat(ImageFormat.JPEG.extension()).isEqualTo("jpg");
    }
}
