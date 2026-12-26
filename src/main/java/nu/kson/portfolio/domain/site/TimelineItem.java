package nu.kson.portfolio.domain.site;

/** One step in the timeline in the about section. */
public record TimelineItem(Translated when, Translated title, Translated text) {

    public TimelineItem {
        when = when == null ? new Translated(null, null) : when;
        title = title == null ? new Translated(null, null) : title;
        text = text == null ? new Translated(null, null) : text;
    }
}
