package nu.kson.portfolio.domain.site;

/** A section of the front page. Its place in the list is its place on the page. */
public record SectionSetting(String id, Boolean visible) {

    public SectionSetting {
        id = id == null ? "" : id;
        visible = visible == null || visible;
    }
}
