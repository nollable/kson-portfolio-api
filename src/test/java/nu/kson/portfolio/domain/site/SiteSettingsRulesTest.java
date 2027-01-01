package nu.kson.portfolio.domain.site;

import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.support.TestSiteSettings;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SiteSettingsRulesTest {

    private static final String TOO_LONG = "x".repeat(SiteSettingsRules.MAX_TEXT + 1);

    private static void assertRejected(SiteSettings settings, String field) {
        assertThatThrownBy(() -> SiteSettingsRules.check(settings))
                .isInstanceOfSatisfying(DomainValidationException.class, e -> assertThat(e.getField()).isEqualTo(field));
    }

    private static SiteSettings withSections(SectionSetting... sections) {
        return new SiteSettings(null, null, List.of(sections), null, null, null, null, null, null, null);
    }

    private static SiteSettings withLists(SiteLists lists) {
        return new SiteSettings(null, lists, null, null, null, null, null, null, null, null);
    }

    private static SiteSettings withSituation(Situation situation) {
        return new SiteSettings(null, null, null, null, situation, null, null, null, null, null);
    }

    @Test
    void acceptsTheDefaults() {
        assertThatCode(() -> SiteSettingsRules.check(SiteSettings.defaults())).doesNotThrowAnyException();
    }

    @Test
    void acceptsATextOfTheMaximumLength() {
        assertThatCode(() -> SiteSettingsRules.check(TestSiteSettings.titled("x".repeat(SiteSettingsRules.MAX_TEXT))))
                .doesNotThrowAnyException();
    }

    @Test
    void rejectsAnUnknownTextKey() {
        assertRejected(TestSiteSettings.withText("hero.nope", "Hej"), "texts.hero.nope");
    }

    @Test
    void rejectsATooLongText() {
        assertRejected(TestSiteSettings.titled(TOO_LONG), "texts.hero.title.sv");
    }

    @Test
    void rejectsATextWithANulCharacter() {
        assertRejected(TestSiteSettings.titled("a\0b"), "texts.hero.title.sv");
    }

    @Test
    void rejectsAnUnknownSection() {
        assertRejected(withSections(new SectionSetting("hero", true), new SectionSetting("blogg", true)), "sections[1].id");
    }

    @Test
    void rejectsASectionListedTwice() {
        assertRejected(withSections(new SectionSetting("hero", true), new SectionSetting("om", true),
                new SectionSetting("hero", false)), "sections[2].id");
    }

    @Test
    void acceptsEveryFeatureTurnedOff() {
        Map<String, Boolean> off = SiteSettings.FEATURES.stream().collect(Collectors.toMap(name -> name, name -> false));
        assertThatCode(() -> SiteSettingsRules.check(new SiteSettings(null, null, null, off, null, null, null, null, null, null)))
                .doesNotThrowAnyException();
    }

    @Test
    void rejectsAnUnknownFeature() {
        assertRejected(new SiteSettings(null, null, null, Map.of("nope", true), null, null, null, null, null, null), "features.nope");
    }

    @Test
    void acceptsEveryGarageItemTurnedOff() {
        Map<String, Boolean> off = GarageSettings.ITEMS.stream().collect(Collectors.toMap(name -> name, name -> false));
        assertThatCode(() -> SiteSettingsRules.check(withGarageItems(off))).doesNotThrowAnyException();
    }

    @Test
    void rejectsAnUnknownGarageItem() {
        assertRejected(withGarageItems(Map.of("piano", true)), "garage.items.piano");
    }

    private static SiteSettings withGarageItems(Map<String, Boolean> items) {
        return new SiteSettings(null, null, null, null, null, null, null, null, new GarageSettings(null, null, null, items), null);
    }

    @Test
    void rejectsATooLongTextInAList() {
        TimelineItem item = new TimelineItem(null, new Translated("", TOO_LONG), null);
        assertRejected(withLists(new SiteLists(List.of(item), null, null)), "lists.timeline[0].title.en");
    }

    @Test
    void rejectsATooLongList() {
        List<Translated> items = Collections.nCopies(SiteSettingsRules.MAX_ITEMS + 1, new Translated("Hej", "Hi"));
        assertRejected(withLists(new SiteLists(null, null, items)), "lists.lines");
    }

    @Test
    void acceptsASituationWithAnEndDate() {
        Situation situation = new Situation(SituationType.VACATION, LocalDate.parse("2026-07-31"), SituationType.CUSTOM,
                new Translated("Pluggar", ""));
        assertThatCode(() -> SiteSettingsRules.check(withSituation(situation))).doesNotThrowAnyException();
    }

    @Test
    void rejectsAnEndDateWithoutWhatComesAfter() {
        assertRejected(withSituation(new Situation(SituationType.VACATION, LocalDate.parse("2026-07-31"), null, null)),
                "situation.then");
    }

    @Test
    void rejectsACustomSituationWithoutText() {
        assertRejected(withSituation(new Situation(SituationType.CUSTOM, null, null, new Translated(" ", ""))), "situation.custom");
    }

    @Test
    void rejectsACustomSituationWithoutTextAfterTheEndDate() {
        assertRejected(withSituation(new Situation(SituationType.VACATION, LocalDate.parse("2026-07-31"), SituationType.CUSTOM, null)),
                "situation.custom");
    }

    @Test
    void rejectsAnUnknownGarment() {
        Figure figure = new Figure("crown", null, null, null, null, null, null);
        assertRejected(new SiteSettings(null, null, null, null, null, null, figure, null, null, null), "figure.head");
    }

    /** The images are named place-garment, and have the pose last where it matters. */
    @Test
    void everyGarmentWithAnImageCanBeChosen() throws IOException {
        List<String> names;
        try (Stream<Path> images = Files.list(Path.of("frontend/src/assets/clothes"))) {
            names = images.map(image -> image.getFileName().toString().replaceAll("(-arms|-thumbs)?\\.png$", ""))
                    .distinct().toList();
        }
        assertThat(names).hasSize(50);
        for (String name : names) {
            String garment = name.substring(name.indexOf('-') + 1);
            Figure figure = switch (name.substring(0, name.indexOf('-'))) {
                case "head" -> new Figure(garment, null, null, null, null, null, null);
                case "eyes" -> new Figure(null, garment, null, null, null, null, null);
                case "neck" -> new Figure(null, null, garment, null, null, null, null);
                case "body" -> new Figure(null, null, null, garment, null, null, null);
                default -> new Figure(null, null, null, null, garment, null, null);
            };
            SiteSettingsRules.check(new SiteSettings(null, null, null, null, null, null, figure, null, null, null));
        }
    }

    @Test
    void rejectsAGarmentInTheWrongPlace() {
        Figure figure = new Figure(null, "beanie", null, null, null, null, null);
        assertRejected(new SiteSettings(null, null, null, null, null, null, figure, null, null, null), "figure.eyes");
    }

    @ParameterizedTest
    @CsvSource({"bob,pop", "breathe,jump", "nod,shake", "still,spin", "bob,wink"})
    void everyMovementCanBeChosen(String idle, String click) {
        Figure figure = new Figure(null, null, null, null, null, idle, click);
        assertThatCode(() -> SiteSettingsRules.check(new SiteSettings(null, null, null, null, null, null, figure, null, null, null)))
                .doesNotThrowAnyException();
    }

    @ParameterizedTest
    @CsvSource({"jump,,figure.idle", ",breathe,figure.click"})
    void rejectsAMovementInTheWrongPlace(String idle, String click, String field) {
        Figure figure = new Figure(null, null, null, null, null, idle, click);
        assertRejected(new SiteSettings(null, null, null, null, null, null, figure, null, null, null), field);
    }

    @Test
    void rejectsAFixedThemeWithoutAName() {
        assertRejected(withTheme(null), "theme.name");
    }

    @Test
    void rejectsAnUnknownTheme() {
        assertRejected(withTheme("disco"), "theme.name");
    }

    @Test
    void acceptsEveryTheme() {
        assertThat(SiteSettingsRules.THEMES).hasSize(10)
                .allSatisfy(name -> assertThatCode(() -> SiteSettingsRules.check(withTheme(name))).doesNotThrowAnyException());
    }

    /** The themes are drawn by the frontend. A theme that is renamed there must be renamed here too. */
    @Test
    void theThemesAreTheOnesInTheFrontend() throws IOException {
        String css = Files.readString(Path.of("frontend/src/themes.css"));
        assertThat(Pattern.compile("\\[data-theme='([a-z-]+)'\\]").matcher(css).results().map(match -> match.group(1)))
                .containsExactlyInAnyOrderElementsOf(SiteSettingsRules.THEMES);
    }

    private static SiteSettings withTheme(String name) {
        return new SiteSettings(null, null, null, null, null, new Theme(ThemeMode.FIXED, name), null, null, null, null);
    }

    /** The keys are the frontend's. A text that is renamed there must be renamed here too. */
    @Test
    void everyTextKeyExistsInTheFrontend() {
        JsonNode texts = JsonMapper.shared().readTree(Path.of("frontend/src/i18n/locales/sv.json"));
        JsonNode mcTexts = JsonMapper.shared().readTree(Path.of("frontend/src/i18n/locales/mc.sv.json"));
        assertThat(SiteSettingsRules.TEXT_KEYS).allSatisfy(key -> {
            String path = "/" + key.replace('.', '/');
            JsonNode text = path.startsWith("/mc/") ? mcTexts.at(path.substring("/mc".length())) : texts.at(path);
            assertThat(text.isString()).as(key).isTrue();
        });
    }

    /** Every text can be edited in admin, where its label has the same name. */
    @Test
    void theTextKeysAreTheSameInAdmin() {
        JsonNode labels = JsonMapper.shared().readTree(Path.of("frontend/src/i18n/locales/admin.sv.json")).at("/site/texts");
        assertThat(leaves("", labels)).containsExactlyInAnyOrderElementsOf(SiteSettingsRules.TEXT_KEYS);
    }

    private static List<String> leaves(String path, JsonNode node) {
        if (!node.isObject()) {
            return List.of(path);
        }
        return node.propertyStream()
                .flatMap(p -> leaves(path.isEmpty() ? p.getKey() : path + "." + p.getKey(), p.getValue()).stream()).toList();
    }

    /** Every section has a name in admin, beside the texts of the list itself. */
    @Test
    void theSectionsAreTheSameInTheFrontend() {
        JsonNode texts = JsonMapper.shared().readTree(Path.of("frontend/src/i18n/locales/admin.sv.json"));
        assertThat(texts.at("/site/sections/names").propertyNames()).containsExactlyInAnyOrderElementsOf(SiteSettings.SECTIONS);
    }

    @Test
    void acceptsEverySectionHidden() {
        SectionSetting[] hidden = SiteSettings.SECTIONS.reversed().stream().map(id -> new SectionSetting(id, false))
                .toArray(SectionSetting[]::new);
        assertThatCode(() -> SiteSettingsRules.check(withSections(hidden))).doesNotThrowAnyException();
    }

    /** Every switch has a label in admin with the same name. */
    @Test
    void theFeaturesAreTheSameInTheFrontend() {
        JsonNode texts = JsonMapper.shared().readTree(Path.of("frontend/src/i18n/locales/admin.sv.json"));
        assertThat(texts.at("/site/features").propertyNames()).containsExactlyInAnyOrderElementsOf(SiteSettings.FEATURES);
    }
}
