package nu.kson.portfolio.domain.site;

import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.support.TestSiteSettings;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.nio.file.Path;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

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
        return new SiteSettings(null, null, List.of(sections), null, null, null, null, null);
    }

    private static SiteSettings withLists(SiteLists lists) {
        return new SiteSettings(null, lists, null, null, null, null, null, null);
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
        assertThatCode(() -> SiteSettingsRules.check(new SiteSettings(null, null, null, off, null, null, null, null)))
                .doesNotThrowAnyException();
    }

    @Test
    void rejectsAnUnknownFeature() {
        assertRejected(new SiteSettings(null, null, null, Map.of("nope", true), null, null, null, null), "features.nope");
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
    void rejectsAnUnknownGarment() {
        Figure figure = new Figure("crown", null, null, null, null, null, null);
        assertRejected(new SiteSettings(null, null, null, null, null, null, figure, null), "figure.head");
    }

    @Test
    void rejectsAFixedThemeWithoutAName() {
        Theme theme = new Theme(ThemeMode.FIXED, null);
        assertRejected(new SiteSettings(null, null, null, null, null, theme, null, null), "theme.name");
    }

    /** The keys are the frontend's. A text that is renamed there must be renamed here too. */
    @Test
    void everyTextKeyExistsInTheFrontend() {
        JsonNode texts = JsonMapper.shared().readTree(Path.of("frontend/src/i18n/locales/sv.json"));
        assertThat(SiteSettingsRules.TEXT_KEYS)
                .allSatisfy(key -> assertThat(texts.at("/" + key.replace('.', '/')).isString()).as(key).isTrue());
    }

    /** Every switch has a label in admin with the same name. */
    @Test
    void theFeaturesAreTheSameInTheFrontend() {
        JsonNode texts = JsonMapper.shared().readTree(Path.of("frontend/src/i18n/locales/admin.sv.json"));
        assertThat(texts.at("/site/features").propertyNames()).containsExactlyInAnyOrderElementsOf(SiteSettings.FEATURES);
    }
}
