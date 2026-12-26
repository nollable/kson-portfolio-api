package nu.kson.portfolio.domain.site;

import nu.kson.portfolio.domain.DomainValidationException;

import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/** What a document must follow to be saved. The first broken rule is reported with the path to the field. */
public final class SiteSettingsRules {

    public static final int MAX_TEXT = 1000;
    public static final int MAX_ITEMS = 30;

    /** The texts that can be changed, named as in the frontend's sv.json. The lists and the situation have their own fields. */
    public static final Set<String> TEXT_KEYS = Set.of(
            "hero.selfHosted", "hero.title", "hero.lead", "hero.projects", "hero.github",
            "about.eyebrow", "about.heading", "about.p1", "about.p2", "about.p3", "about.offlineLabel",
            "contact.title", "contact.name", "contact.intro",
            "contact.facts.location", "contact.facts.locationValue", "contact.facts.stack", "contact.facts.stackValue",
            "contact.facts.likes", "contact.facts.likesValue", "contact.facts.background", "contact.facts.backgroundValue",
            "contact.send", "contact.cv", "contact.cvSv", "contact.cvEn", "contact.copyEmail", "contact.copied",
            "contact.linkedin", "contact.github",
            "situation.JOB_SEEKING.line", "situation.INTERNSHIP.line", "situation.EMPLOYED.line", "situation.VACATION.line");

    // The clothes have the same names as in the frontend's clothes.ts.
    private static final Set<String> HEAD = clothes("beanie", "santa", "cap", "straw-hat", "southwester", "witch-hat",
            "midsummer-wreath", "headphones");
    private static final Set<String> EYES = clothes("sunglasses", "round-glasses", "ski-goggles");
    private static final Set<String> NECK = clothes("scarf", "bandana", "tie");
    private static final Set<String> BODY = clothes("hoodie", "raincoat", "winter-jacket", "leather-jacket",
            "flannel-shirt", "hawaiian-shirt", "christmas-sweater", "blazer");
    private static final Set<String> EXTRA = clothes("parrot", "raspberry-pi");

    // Only the standard choices exist so far. Animations and themes are added with the parts that draw them.
    private static final Set<String> IDLE_MOVES = Set.of("bob");
    private static final Set<String> CLICK_MOVES = Set.of("pop");
    private static final Set<String> THEMES = Set.of();

    private SiteSettingsRules() {
    }

    public static void check(SiteSettings settings) {
        settings.texts().forEach((key, text) -> {
            known("texts." + key, key, TEXT_KEYS);
            length("texts." + key, text);
        });
        checkLists(settings.lists());
        checkSections(settings.sections());
        settings.features().keySet().forEach(name -> known("features." + name, name, SiteSettings.FEATURES));
        checkSituation(settings.situation());
        checkTheme(settings.theme());
        checkFigure(settings.figure());
    }

    private static void checkLists(SiteLists lists) {
        if (lists.timeline() != null) {
            size("lists.timeline", lists.timeline());
            for (int i = 0; i < lists.timeline().size(); i++) {
                TimelineItem item = lists.timeline().get(i);
                String field = "lists.timeline[" + i + "]";
                length(field + ".when", item.when());
                length(field + ".title", item.title());
                length(field + ".text", item.text());
            }
        }
        checkTexts("lists.offline", lists.offline());
        checkTexts("lists.lines", lists.lines());
    }

    private static void checkTexts(String field, List<Translated> texts) {
        if (texts == null) {
            return;
        }
        size(field, texts);
        for (int i = 0; i < texts.size(); i++) {
            length(field + "[" + i + "]", texts.get(i));
        }
    }

    private static void checkSections(List<SectionSetting> sections) {
        Set<String> seen = new HashSet<>();
        for (int i = 0; i < sections.size(); i++) {
            String field = "sections[" + i + "].id";
            String id = sections.get(i).id();
            known(field, id, SiteSettings.SECTIONS);
            if (!seen.add(id)) {
                throw new DomainValidationException(field, "Section " + id + " is listed twice");
            }
        }
    }

    private static void checkSituation(Situation situation) {
        length("situation.custom", situation.custom());
        if (situation.until() != null && situation.then() == null) {
            throw new DomainValidationException("situation.then", "An end date needs what applies after it");
        }
        Translated custom = situation.custom();
        if (situation.usesCustom() && (custom == null || (custom.sv().isEmpty() && custom.en().isEmpty()))) {
            throw new DomainValidationException("situation.custom", "Your own situation needs a text");
        }
    }

    private static void checkTheme(Theme theme) {
        if (theme.name() != null) {
            known("theme.name", theme.name(), THEMES);
        } else if (theme.mode() == ThemeMode.FIXED) {
            throw new DomainValidationException("theme.name", "A fixed theme needs a name");
        }
    }

    private static void checkFigure(Figure figure) {
        known("figure.head", figure.head(), HEAD);
        known("figure.eyes", figure.eyes(), EYES);
        known("figure.neck", figure.neck(), NECK);
        known("figure.body", figure.body(), BODY);
        known("figure.extra", figure.extra(), EXTRA);
        known("figure.idle", figure.idle(), IDLE_MOVES);
        known("figure.click", figure.click(), CLICK_MOVES);
    }

    /** What a place on the figure can have: these, nothing, or whatever suits the theme and the weather. */
    private static Set<String> clothes(String... names) {
        Set<String> result = new HashSet<>(Set.of(names));
        result.add(Figure.AUTO);
        result.add(Figure.NONE);
        return Set.copyOf(result);
    }

    private static void known(String field, String value, Collection<String> allowed) {
        if (!allowed.contains(value)) {
            throw new DomainValidationException(field, "Unknown value: " + value);
        }
    }

    private static void length(String field, Translated text) {
        if (text == null) {
            return;
        }
        length(field + ".sv", text.sv());
        length(field + ".en", text.en());
    }

    private static void length(String field, String text) {
        if (text.length() > MAX_TEXT) {
            throw new DomainValidationException(field, "At most " + MAX_TEXT + " characters");
        }
    }

    private static void size(String field, List<?> items) {
        if (items.size() > MAX_ITEMS) {
            throw new DomainValidationException(field, "At most " + MAX_ITEMS + " items");
        }
    }
}
