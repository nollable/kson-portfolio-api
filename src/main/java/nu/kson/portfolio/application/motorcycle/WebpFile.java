package nu.kson.portfolio.application.motorcycle;

import nu.kson.portfolio.domain.DomainValidationException;

import java.nio.charset.StandardCharsets;
import java.util.Set;

/**
 * Reads the size of a WebP photo and refuses everything that could hold metadata, such as GPS coordinates. Only the
 * blocks a still image needs are let through, so an unknown block is refused as well.
 *
 * <p>The format: "RIFF", length, "WEBP", then blocks of a four letter name, length and content, padded to an even length.
 */
record WebpFile(int width, int height) {

    private static final String FIELD = "file";
    private static final Set<String> METADATA = Set.of("EXIF", "XMP ");
    private static final Set<String> HARMLESS = Set.of("ALPH", "ICCP");
    private static final int FILE_HEADER = 12;
    private static final int BLOCK_HEADER = 8;

    static WebpFile parse(byte[] file) {
        if (file.length < FILE_HEADER || !"RIFF".equals(name(file, 0)) || !"WEBP".equals(name(file, 8))) {
            throw new DomainValidationException(FIELD, "Only WebP images are allowed");
        }
        // Anything after the declared end would be saved without being checked.
        if (littleEndian(file, 4, 4) + 8 != file.length) {
            throw damaged();
        }
        WebpFile canvas = null;
        WebpFile picture = null;
        int position = FILE_HEADER;
        while (position < file.length) {
            if (file.length - position < BLOCK_HEADER) {
                throw damaged();
            }
            String block = name(file, position);
            long length = littleEndian(file, position + 4, 4);
            int content = position + BLOCK_HEADER;
            long end = content + length + (length & 1);
            if (end > file.length) {
                throw damaged();
            }
            if (METADATA.contains(block)) {
                throw new DomainValidationException(FIELD,
                        "The image has metadata (" + block.strip() + "), which can tell where it was taken");
            }
            switch (block) {
                case "VP8X" -> canvas = canvas(file, content, length);
                case "VP8 " -> picture = lossy(file, content, length);
                case "VP8L" -> picture = lossless(file, content, length);
                default -> {
                    if (!HARMLESS.contains(block)) {
                        throw new DomainValidationException(FIELD, "Only WebP still images without extra data are allowed");
                    }
                }
            }
            position = (int) end;
        }
        if (picture == null) {
            throw damaged();
        }
        return canvas == null ? picture : canvas;
    }

    /** Extended format: flags and reserved bytes, then width - 1 and height - 1 in three bytes each. */
    private static WebpFile canvas(byte[] file, int at, long length) {
        requireLength(length, 10);
        return new WebpFile((int) littleEndian(file, at + 4, 3) + 1, (int) littleEndian(file, at + 7, 3) + 1);
    }

    /** VP8 key frame: three bytes of frame data, a start code, then width and height in 14 bits each. */
    private static WebpFile lossy(byte[] file, int at, long length) {
        requireLength(length, 10);
        int width = (int) littleEndian(file, at + 6, 2) & 0x3FFF;
        int height = (int) littleEndian(file, at + 8, 2) & 0x3FFF;
        if (littleEndian(file, at + 3, 3) != 0x2A019D || width == 0 || height == 0) {
            throw damaged();
        }
        return new WebpFile(width, height);
    }

    /** VP8L: a signature byte, then width - 1 and height - 1 in 14 bits each. */
    private static WebpFile lossless(byte[] file, int at, long length) {
        requireLength(length, 5);
        if (file[at] != 0x2F) {
            throw damaged();
        }
        long bits = littleEndian(file, at + 1, 4);
        return new WebpFile((int) (bits & 0x3FFF) + 1, (int) (bits >> 14 & 0x3FFF) + 1);
    }

    private static void requireLength(long length, int min) {
        if (length < min) {
            throw damaged();
        }
    }

    private static String name(byte[] file, int at) {
        return new String(file, at, 4, StandardCharsets.ISO_8859_1);
    }

    private static long littleEndian(byte[] file, int at, int bytes) {
        long value = 0;
        for (int i = 0; i < bytes; i++) {
            value |= (file[at + i] & 0xFFL) << (8 * i);
        }
        return value;
    }

    private static DomainValidationException damaged() {
        return new DomainValidationException(FIELD, "The WebP image is damaged");
    }
}
