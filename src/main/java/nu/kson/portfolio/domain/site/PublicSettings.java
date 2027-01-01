package nu.kson.portfolio.domain.site;

import java.time.LocalDate;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * The part of the published settings that visitors get. Anyone can read it, so it only holds the texts that the page
 * shows on a day, or after the end date of the situation. A text that is not known to be shown is left out.
 *
 * <p>Applied when the settings are read, so it also covers versions that were published before a rule was added.
 * Admin gets the whole document, so a text is still there when its situation or section is chosen again.
 */
public final class PublicSettings {

    private PublicSettings() {
    }

    public static SiteSettings of(SiteSettings published, LocalDate day) {
        SiteSettings settings = published.on(day);
        boolean about = isVisible(settings, "om");
        Situation situation = settings.situation();
        // The label is in the hero and in the contact card, which belongs to "om".
        Translated custom = about || isVisible(settings, "hero") ? situation.custom() : null;
        Map<String, Translated> texts = settings.texts().entrySet().stream()
                .filter(text -> isShown(settings, text.getKey()))
                .collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue));
        return new SiteSettings(texts, about ? settings.lists() : null, settings.sections(), settings.features(),
                new Situation(situation.type(), situation.until(), situation.then(), custom),
                settings.theme(), settings.figure(), settings.weather(), settings.garage(),
                settings.homelab());
    }

    private static boolean isShown(SiteSettings settings, String key) {
        if (!SiteSettingsRules.TEXT_KEYS.contains(key)) {
            return false;
        }
        String[] path = key.split("\\.");
        return switch (path[0]) {
            // The button to the projects goes away with them.
            case "hero" -> isVisible(settings, "hero") && (!key.equals("hero.projects") || isVisible(settings, "projekt"));
            case "about", "contact" -> isVisible(settings, "om");
            case "situation" -> isVisible(settings, "om") && settings.situation().chooses(SituationType.valueOf(path[1]));
            // The motorcycle pages are gone when their feature is turned off.
            case "mc" -> settings.features().get("mc");
            default -> false;
        };
    }

    private static boolean isVisible(SiteSettings settings, String section) {
        return settings.sections().stream().anyMatch(s -> s.id().equals(section) && s.visible());
    }
}
