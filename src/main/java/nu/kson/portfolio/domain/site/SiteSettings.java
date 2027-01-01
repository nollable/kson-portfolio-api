package nu.kson.portfolio.domain.site;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Everything that can be changed on the front page, and the texts on the other pages, saved as one document per version.
 *
 * <p>A missing value means the standard value, here and in the records inside. That is what lets an old version
 * be read after new settings have been added. {@code texts} only holds what differs from the frontend's own texts.
 *
 * <p>The values are not checked here, because a published version must always be readable. {@link SiteSettingsRules}
 * checks them before they are saved.
 */
public record SiteSettings(Map<String, Translated> texts, SiteLists lists, List<SectionSetting> sections,
                           Map<String, Boolean> features, Situation situation, Theme theme, Figure figure,
                           Weather weather, GarageSettings garage, HomelabSettings homelab) {

    /** The ids on the page, in the standard order. */
    public static final List<String> SECTIONS = List.of("hero", "karta", "projekt", "homelab", "om");

    /** Parts that can be turned off. All are on by default. The frontend has the same names in features.ts. */
    public static final List<String> FEATURES = List.of("terminal", "robots", "overclock", "game", "outages", "deploys",
            "uptime", "visitors", "scene", "decor", "mc");

    public SiteSettings {
        texts = withoutNulls(texts);
        lists = lists == null ? new SiteLists(null, null, null) : lists;
        sections = withMissingSections(sections);
        features = withMissingFeatures(features);
        situation = situation == null ? new Situation(null, null, null, null) : situation;
        theme = theme == null ? new Theme(null, null) : theme;
        figure = figure == null ? new Figure(null, null, null, null, null, null, null) : figure;
        weather = weather == null ? new Weather(null) : weather;
        garage = garage == null ? new GarageSettings(null, null, null, null) : garage;
        homelab = homelab == null ? new HomelabSettings(null, null, null) : homelab;
    }

    public static SiteSettings defaults() {
        return new SiteSettings(null, null, null, null, null, null, null, null, null, null);
    }

    /** The settings as they apply on a day, see {@link Situation#on}. */
    public SiteSettings on(LocalDate day) {
        return new SiteSettings(texts, lists, sections, features, situation.on(day), theme, figure, weather, garage,
                homelab);
    }

    private static Map<String, Translated> withoutNulls(Map<String, Translated> texts) {
        Map<String, Translated> result = new LinkedHashMap<>();
        if (texts != null) {
            texts.forEach((key, text) -> {
                if (text != null) {
                    result.put(key, text);
                }
            });
        }
        return Collections.unmodifiableMap(result);
    }

    /** A section the document does not mention goes last, so a new one shows up without a new version. */
    private static List<SectionSetting> withMissingSections(List<SectionSetting> sections) {
        List<SectionSetting> result = new ArrayList<>();
        if (sections != null) {
            sections.stream().filter(Objects::nonNull).forEach(result::add);
        }
        for (String id : SECTIONS) {
            if (result.stream().noneMatch(s -> s.id().equals(id))) {
                result.add(new SectionSetting(id, true));
            }
        }
        return List.copyOf(result);
    }

    private static Map<String, Boolean> withMissingFeatures(Map<String, Boolean> features) {
        Map<String, Boolean> result = new LinkedHashMap<>();
        FEATURES.forEach(name -> result.put(name, true));
        if (features != null) {
            features.forEach((name, on) -> result.put(name, on == null || on));
        }
        return Collections.unmodifiableMap(result);
    }
}
