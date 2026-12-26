package nu.kson.portfolio.domain.site;

import java.util.List;
import java.util.Objects;

/** The lists on the front page. {@code null} means the standard list from the frontend, an empty list is empty. */
public record SiteLists(List<TimelineItem> timeline, List<Translated> offline, List<Translated> lines) {

    public SiteLists {
        timeline = withoutNulls(timeline);
        offline = withoutNulls(offline);
        lines = withoutNulls(lines);
    }

    private static <T> List<T> withoutNulls(List<T> list) {
        return list == null ? null : list.stream().filter(Objects::nonNull).toList();
    }
}
