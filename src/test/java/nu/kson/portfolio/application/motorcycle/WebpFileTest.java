package nu.kson.portfolio.application.motorcycle;

import nu.kson.portfolio.domain.DomainValidationException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;

import static nu.kson.portfolio.support.TestImages.encode;
import static nu.kson.portfolio.support.TestImages.webp;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class WebpFileTest {

    private static void assertRefused(byte[] file, String message) {
        assertThatThrownBy(() -> WebpFile.parse(file)).isInstanceOf(DomainValidationException.class)
                .hasMessageContaining(message).extracting("field").isEqualTo("file");
    }

    /** With one more block last, and the length in the header corrected. */
    private static byte[] withBlock(byte[] file, String name, byte[] content) {
        byte[] result = Arrays.copyOf(file, file.length + 8 + content.length);
        System.arraycopy(name.getBytes(StandardCharsets.ISO_8859_1), 0, result, file.length, 4);
        result[file.length + 4] = (byte) content.length;
        System.arraycopy(content, 0, result, file.length + 8, content.length);
        int length = result.length - 8;
        for (int i = 0; i < 4; i++) {
            result[4 + i] = (byte) (length >> (8 * i));
        }
        return result;
    }

    @ParameterizedTest
    @ValueSource(strings = {"lossy", "lossless", "alpha"})
    void readsTheSizeFromEveryKindOfStillImage(String name) {
        assertThat(WebpFile.parse(webp(name))).isEqualTo(new WebpFile(40, 30));
    }

    @Test
    void refusesAPhotoWithGpsCoordinates() {
        assertRefused(webp("gps-exif"), "metadata (EXIF)");
    }

    @Test
    void refusesXmp() {
        assertRefused(webp("xmp"), "metadata (XMP)");
    }

    /** Some programs add it to a simple file without the VP8X block that should announce it. */
    @Test
    void refusesExifThatIsNotAnnounced() {
        assertRefused(withBlock(webp("lossy"), "EXIF", new byte[]{1, 2}), "metadata (EXIF)");
    }

    @Test
    void refusesAnUnknownBlock() {
        assertRefused(withBlock(webp("lossy"), "exif", new byte[]{1, 2}), "without extra data");
    }

    @Test
    void refusesAnimations() {
        assertRefused(webp("animated"), "still images");
    }

    @Test
    void refusesDataAfterTheEnd() {
        byte[] file = webp("lossy");
        assertRefused(Arrays.copyOf(file, file.length + 10), "damaged");
    }

    @Test
    void refusesOtherFormats() {
        assertRefused(encode(40, 30, "png"), "Only WebP");
        assertRefused(encode(40, 30, "jpg"), "Only WebP");
        assertRefused("RIFF".getBytes(StandardCharsets.US_ASCII), "Only WebP");
    }

    /** Never an exception of another kind, which would be a 500. */
    @ParameterizedTest
    @ValueSource(strings = {"lossy", "lossless", "alpha", "gps-exif"})
    void refusesAFileCutOffAnywhere(String name) {
        byte[] file = webp(name);
        for (int length = 0; length < file.length; length++) {
            byte[] cut = Arrays.copyOf(file, length);
            assertThatThrownBy(() -> WebpFile.parse(cut)).isInstanceOf(DomainValidationException.class);
        }
    }

    /** The header is right, but the blocks say they are longer than the file. */
    @Test
    void refusesABlockLongerThanTheFile() {
        byte[] file = webp("lossy");
        file[18] = 0x7F;
        file[19] = (byte) 0xFF;
        assertRefused(file, "damaged");
    }

    @Test
    void refusesAFileWithoutAPicture() {
        assertRefused(withBlock(Arrays.copyOf(webp("lossy"), 12), "ICCP", new byte[]{1, 2}), "damaged");
    }
}
