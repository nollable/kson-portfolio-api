package nu.kson.portfolio.domain.site;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * The garage on the motorcycle page.
 *
 * @param decor whether the room is decorated after the theme
 * @param items the things in the room that can be turned off. All are on by default
 */
public record GarageSettings(GarageView view, GarageStyle style, Boolean decor, Map<String, Boolean> items) {

    /** The frontend has the same names in GarageItem in types.ts. */
    public static final List<String> ITEMS = List.of("engine", "air", "sofa", "speakers", "arcade", "pool", "desk",
            "bike", "printer", "rack");

    public GarageSettings {
        view = view == null ? GarageView.CLASSIC : view;
        style = style == null ? GarageStyle.AUTO : style;
        decor = decor == null || decor;
        items = withMissingItems(items);
    }

    private static Map<String, Boolean> withMissingItems(Map<String, Boolean> items) {
        Map<String, Boolean> result = new LinkedHashMap<>();
        ITEMS.forEach(name -> result.put(name, true));
        if (items != null) {
            items.forEach((name, on) -> result.put(name, on == null || on));
        }
        return Collections.unmodifiableMap(result);
    }
}
