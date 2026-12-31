package nu.kson.portfolio.support;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import javax.imageio.ImageIO;

/** Real image files. The WebP ones are 40x30 gradients in src/test/resources/mc. */
public final class TestImages {

    private TestImages() {
    }

    /** For example {@code webp("lossy")}. The position in gps-exif is the observatory in Greenwich. */
    public static byte[] webp(String name) {
        try (InputStream in = TestImages.class.getResourceAsStream("/mc/" + name + ".webp")) {
            return in.readAllBytes();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    public static byte[] png(int width, int height) {
        return encode(width, height, "png");
    }

    public static byte[] encode(int width, int height, String format) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try {
            ImageIO.write(new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB), format, out);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return out.toByteArray();
    }
}
