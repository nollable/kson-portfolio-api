package nu.kson.portfolio.domain.motorcycle;

/**
 * A photo from the motorcycle's gallery, used in a log entry.
 *
 * @param thumbnail shown while the entry is folded, see {@link LogEntry#MAX_THUMBNAILS}
 * @param caption   what the photo shows on this occasion
 */
public record LogImage(MotorcycleImage image, LogImageRole role, boolean thumbnail, String caption, String captionEn) {

    public LogImage {
        MotorcycleText.notNull("image", image);
        MotorcycleText.notNull("role", role);
        caption = MotorcycleText.optional("caption", caption, 500);
        captionEn = MotorcycleText.optional("captionEn", captionEn, 500);
    }

    /** Without a caption, and only shown when the entry is unfolded. */
    public LogImage(MotorcycleImage image, LogImageRole role) {
        this(image, role, false, "", "");
    }
}
