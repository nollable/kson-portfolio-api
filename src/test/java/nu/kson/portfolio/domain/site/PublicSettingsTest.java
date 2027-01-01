package nu.kson.portfolio.domain.site;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

class PublicSettingsTest {

    private static final LocalDate TODAY = LocalDate.parse("2026-01-01");
    private static final Translated TEXT = new Translated("Egen", "Own");
    private static final SiteLists LISTS = new SiteLists(List.of(new TimelineItem(TEXT, TEXT, TEXT)), List.of(TEXT), List.of(TEXT));

    /** Every text and list changed, as seen by a visitor. */
    private static SiteSettings visible(Situation situation, String... hiddenSections) {
        Map<String, Translated> texts = SiteSettingsRules.TEXT_KEYS.stream().collect(Collectors.toMap(Function.identity(), key -> TEXT));
        List<SectionSetting> sections = List.of(hiddenSections).stream().map(id -> new SectionSetting(id, false)).toList();
        return PublicSettings.of(new SiteSettings(texts, LISTS, sections, null, situation, null, null, null, null, null), TODAY);
    }

    private static Set<String> keys(SiteSettings settings, String prefix) {
        return settings.texts().keySet().stream().filter(key -> key.startsWith(prefix)).collect(Collectors.toSet());
    }

    private static Set<String> allKeys(String prefix) {
        return SiteSettingsRules.TEXT_KEYS.stream().filter(key -> key.startsWith(prefix)).collect(Collectors.toSet());
    }

    @Test
    void everythingOnTheStandardPageIsPublic() {
        SiteSettings settings = visible(null);
        for (String part : List.of("hero.", "about.", "contact.", "mc.")) {
            assertThat(keys(settings, part)).isNotEmpty().isEqualTo(allKeys(part));
        }
        assertThat(settings.lists()).isEqualTo(LISTS);
    }

    @Test
    void onlyTheLineOfTheChosenSituationIsPublic() {
        assertThat(keys(visible(new Situation(SituationType.VACATION, null, null, null)), "situation."))
                .containsExactly("situation.VACATION.line");
    }

    @Test
    void theLineThatAppliesAfterTheEndDateIsPublicToo() {
        Situation situation = new Situation(SituationType.VACATION, TODAY, SituationType.EMPLOYED, null);
        assertThat(keys(visible(situation), "situation."))
                .containsExactlyInAnyOrder("situation.VACATION.line", "situation.EMPLOYED.line");
    }

    @Test
    void theStandardLineIsPublicWhenNothingIsChosenForAfterTheEndDate() {
        assertThat(keys(visible(new Situation(SituationType.VACATION, TODAY, null, null)), "situation."))
                .containsExactlyInAnyOrder("situation.VACATION.line", "situation.JOB_SEEKING.line");
    }

    @Test
    void theLineIsNoLongerPublicTheDayAfterTheEndDate() {
        Situation situation = new Situation(SituationType.VACATION, TODAY.minusDays(1), SituationType.EMPLOYED, null);
        assertThat(keys(visible(situation), "situation.")).containsExactly("situation.EMPLOYED.line");
    }

    @Test
    void whatComesAfterIsNotPublicWithoutAnEndDate() {
        Situation situation = new Situation(SituationType.EMPLOYED, null, SituationType.VACATION, null);
        assertThat(visible(situation).situation().then()).isNull();
        assertThat(keys(visible(situation), "situation.")).containsExactly("situation.EMPLOYED.line");
    }

    @Test
    void theTextsOfAHiddenAboutSectionAreNotPublic() {
        SiteSettings settings = visible(null, "om");
        for (String part : List.of("about.", "contact.", "situation.")) {
            assertThat(keys(settings, part)).isEmpty();
        }
        assertThat(keys(settings, "hero.")).isEqualTo(allKeys("hero."));
        assertThat(settings.lists()).isEqualTo(new SiteLists(null, null, null));
    }

    @Test
    void theTextsOfAHiddenHeroAreNotPublic() {
        SiteSettings settings = visible(null, "hero");
        assertThat(keys(settings, "hero.")).isEmpty();
        assertThat(keys(settings, "about.")).isEqualTo(allKeys("about."));
    }

    @Test
    void theButtonToHiddenProjectsIsNotPublic() {
        assertThat(visible(null, "projekt").texts()).doesNotContainKey("hero.projects").containsKey("hero.github");
    }

    @Test
    void theTextsOfTheMotorcyclePagesAreNotPublicWhenThePagesAreOff() {
        Map<String, Translated> texts = Map.of("mc.garage.lead", TEXT, "hero.title", TEXT);
        SiteSettings settings = new SiteSettings(texts, null, null, Map.of("mc", false), null, null, null, null, null, null);
        assertThat(PublicSettings.of(settings, TODAY).texts()).containsOnlyKeys("hero.title");
    }

    @Test
    void theCustomTextIsPublicAsLongAsItIsShownSomewhere() {
        Situation custom = new Situation(SituationType.CUSTOM, null, null, TEXT);
        assertThat(visible(custom, "hero").situation()).isEqualTo(custom);
        assertThat(visible(custom, "om").situation()).isEqualTo(custom);
        assertThat(visible(custom, "hero", "om").situation().custom()).isNull();
    }

    @Test
    void aTextThatNoLongerExistsIsNotPublic() {
        SiteSettings old = new SiteSettings(Map.of("hero.removed", TEXT), null, null, null, null, null, null, null, null, null);
        assertThat(PublicSettings.of(old, TODAY).texts()).isEmpty();
    }

    @Test
    void theOtherSettingsAreUnchanged() {
        assertThat(PublicSettings.of(SiteSettings.defaults(), TODAY)).isEqualTo(SiteSettings.defaults());
    }

    @Test
    void visitorsGetTheGarageSettings() {
        GarageSettings garage = new GarageSettings(GarageView.ROOM, GarageStyle.BRICK, false, Map.of("sofa", false));
        SiteSettings settings = new SiteSettings(null, null, null, null, null, null, null, null, garage, null);
        assertThat(PublicSettings.of(settings, TODAY).garage()).isEqualTo(garage);
    }

    @Test
    void visitorsGetTheHomelabViews() {
        HomelabSettings homelab = new HomelabSettings(HomelabView.ORBIT, DeployView.LAUNCH, true);
        SiteSettings settings = new SiteSettings(null, null, null, null, null, null, null, null, null, homelab);
        assertThat(PublicSettings.of(settings, TODAY).homelab()).isEqualTo(homelab);
    }
}
