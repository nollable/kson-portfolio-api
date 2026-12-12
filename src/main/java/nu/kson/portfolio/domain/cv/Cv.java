package nu.kson.portfolio.domain.cv;

import nu.kson.portfolio.domain.DomainValidationException;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Arrays;

/** The CV that visitors can download: one PDF, replaced as a whole. */
public record Cv(byte[] content, Instant updatedAt) {

    private static final byte[] PDF_MAGIC = "%PDF-".getBytes(StandardCharsets.US_ASCII);

    public Cv {
        if (content == null || content.length == 0) {
            throw new DomainValidationException("file", "The file is empty");
        }
        if (!looksLikePdf(content)) {
            throw new DomainValidationException("file", "Only PDF files are allowed");
        }
        if (updatedAt == null) {
            throw new DomainValidationException("updatedAt", "updatedAt must not be null");
        }
    }

    /** True when the file starts like a PDF. The name and the content type the browser sends are never trusted. */
    public static boolean looksLikePdf(byte[] content) {
        return content != null && content.length >= PDF_MAGIC.length
                && Arrays.equals(content, 0, PDF_MAGIC.length, PDF_MAGIC, 0, PDF_MAGIC.length);
    }
}
