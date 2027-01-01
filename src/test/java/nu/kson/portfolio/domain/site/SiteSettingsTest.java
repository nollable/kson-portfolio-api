package nu.kson.portfolio.domain.site;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

class SiteSettingsTest {

    private static SiteSettings withSections(List<SectionSetting> sections) {
        return new SiteSettings(null, null, sections, null, null, null, null, null, null, null);
    }

    @Test
    void theDefaultsAreTheOnesInThePlan() {
        SiteSettings settings = SiteSettings.defaults();
        assertThat(settings.texts()).isEmpty();
        assertThat(settings.lists()).isEqualTo(new SiteLists(null, null, null));
        assertThat(settings.sections()).extracting(SectionSetting::id).containsExactly("hero", "karta", "projekt", "homelab", "om");
        assertThat(settings.sections()).allMatch(SectionSetting::visible);
        assertThat(settings.features()).containsOnlyKeys("terminal", "robots", "overclock", "game", "outages", "deploys",
                "uptime", "visitors", "scene", "decor", "mc");
        assertThat(settings.features()).allSatisfy((name, on) -> assertThat(on).as(name).isTrue());
        assertThat(settings.situation()).isEqualTo(new Situation(SituationType.JOB_SEEKING, null, null, null));
        assertThat(settings.theme()).isEqualTo(new Theme(ThemeMode.AUTO, null));
        assertThat(settings.figure()).isEqualTo(new Figure("AUTO", "AUTO", "AUTO", "AUTO", "NONE", "bob", "pop"));
        assertThat(settings.weather().enabled()).isTrue();
        assertThat(settings.garage().view()).isEqualTo(GarageView.CLASSIC);
        assertThat(settings.garage().style()).isEqualTo(GarageStyle.AUTO);
        assertThat(settings.garage().decor()).isTrue();
        assertThat(settings.garage().items()).containsOnlyKeys("engine", "air", "sofa", "speakers", "arcade", "pool",
                "desk", "bike", "printer", "rack");
        assertThat(settings.garage().items()).allSatisfy((name, on) -> assertThat(on).as(name).isTrue());
    }

    @Test
    void aSectionThatIsNotMentionedGoesLast() {
        SiteSettings settings = withSections(List.of(new SectionSetting("om", false), new SectionSetting("hero", true)));
        assertThat(settings.sections()).extracting(SectionSetting::id).containsExactly("om", "hero", "karta", "projekt", "homelab");
        assertThat(settings.sections().getFirst().visible()).isFalse();
    }

    @Test
    void aFeatureThatIsNotMentionedIsOn() {
        SiteSettings settings = new SiteSettings(null, null, null, Map.of("game", false), null, null, null, null, null, null);
        assertThat(settings.features()).containsEntry("game", false).containsEntry("terminal", true).containsEntry("robots", true);
    }

    @Test
    void whatIsNotMentionedInTheGarageIsTheStandard() {
        GarageSettings garage = new GarageSettings(GarageView.ROOM, null, null, Map.of("sofa", false));
        assertThat(garage.view()).isEqualTo(GarageView.ROOM);
        assertThat(garage.style()).isEqualTo(GarageStyle.AUTO);
        assertThat(garage.decor()).isTrue();
        assertThat(garage.items()).containsEntry("sofa", false).containsEntry("pool", true);
    }

    @Test
    void theGarageIsTheSameOnEveryDay() {
        GarageSettings garage = new GarageSettings(GarageView.ROOM, GarageStyle.NEON, false, null);
        SiteSettings settings = new SiteSettings(null, null, null, null, null, null, null, null, garage, null);
        assertThat(settings.on(LocalDate.parse("2026-07-31")).garage()).isEqualTo(garage);
    }

    @Test
    void aPageSavedBeforeTheMotorcyclesHasThemOn() {
        Map<String, Boolean> saved = SiteSettings.FEATURES.stream().filter(name -> !name.equals("mc"))
                .collect(Collectors.toMap(name -> name, name -> false));
        SiteSettings settings = new SiteSettings(null, null, null, saved, null, null, null, null, null, null);
        assertThat(settings.features()).containsEntry("mc", true).containsEntry("terminal", false);
    }

    @Test
    void theNameOfAThemeIsKeptOnlyWhenTheThemeIsFixed() {
        assertThat(new Theme(ThemeMode.FIXED, "lucia").name()).isEqualTo("lucia");
        assertThat(new Theme(ThemeMode.AUTO, "lucia").name()).isNull();
        assertThat(new Theme(ThemeMode.NEUTRAL, "lucia").name()).isNull();
    }

    @Test
    void theCustomTextIsDroppedWhenItIsNotChosen() {
        Translated text = new Translated("Pluggar", "Studying");
        LocalDate until = LocalDate.parse("2026-07-31");
        assertThat(new Situation(SituationType.EMPLOYED, null, null, text).custom()).isNull();
        assertThat(new Situation(SituationType.EMPLOYED, until, SituationType.VACATION, text).custom()).isNull();
        assertThat(new Situation(SituationType.EMPLOYED, null, SituationType.CUSTOM, text).custom()).isNull();
    }

    @Test
    void theCustomTextIsKeptWhenItAppliesNowOrLater() {
        Translated text = new Translated("Pluggar", "Studying");
        LocalDate until = LocalDate.parse("2026-07-31");
        assertThat(new Situation(SituationType.CUSTOM, null, null, text).custom()).isEqualTo(text);
        assertThat(new Situation(SituationType.EMPLOYED, until, SituationType.CUSTOM, text).custom()).isEqualTo(text);
    }

    @Test
    void theSituationChangesTheDayAfterTheEndDate() {
        LocalDate until = LocalDate.parse("2026-07-31");
        Situation situation = new Situation(SituationType.EMPLOYED, until, SituationType.VACATION, null);
        assertThat(situation.on(until)).isEqualTo(situation);
        assertThat(situation.on(until.plusDays(1))).isEqualTo(new Situation(SituationType.VACATION, null, null, null));
    }

    @Test
    void theStandardSituationAppliesWhenNothingIsChosenForAfterTheEndDate() {
        LocalDate until = LocalDate.parse("2026-07-31");
        Situation passed = new Situation(SituationType.CUSTOM, until, null, new Translated("Pluggar", "")).on(until.plusDays(1));
        assertThat(passed).isEqualTo(new Situation(SituationType.JOB_SEEKING, null, null, null));
    }

    @Test
    void aCustomTextThatAppliesAfterTheEndDateIsKept() {
        Translated text = new Translated("Pluggar", "Studying");
        LocalDate until = LocalDate.parse("2026-07-31");
        Situation passed = new Situation(SituationType.EMPLOYED, until, SituationType.CUSTOM, text).on(until.plusDays(1));
        assertThat(passed).isEqualTo(new Situation(SituationType.CUSTOM, null, null, text));
    }

    @Test
    void aSituationWithoutAnEndDateNeverChanges() {
        Situation situation = new Situation(SituationType.EMPLOYED, null, null, null);
        assertThat(situation.on(LocalDate.parse("2099-01-01"))).isEqualTo(situation);
    }

    @Test
    void anEmptyListIsNotTheSameAsTheStandardList() {
        assertThat(new SiteLists(List.of(), null, null).timeline()).isEmpty();
        assertThat(new SiteLists(null, null, null).timeline()).isNull();
    }
}
