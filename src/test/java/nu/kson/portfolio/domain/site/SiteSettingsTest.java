package nu.kson.portfolio.domain.site;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class SiteSettingsTest {

    private static SiteSettings withSections(List<SectionSetting> sections) {
        return new SiteSettings(null, null, sections, null, null, null, null, null);
    }

    @Test
    void theDefaultsAreTheOnesInThePlan() {
        SiteSettings settings = SiteSettings.defaults();
        assertThat(settings.texts()).isEmpty();
        assertThat(settings.lists()).isEqualTo(new SiteLists(null, null, null));
        assertThat(settings.sections()).extracting(SectionSetting::id).containsExactly("hero", "karta", "projekt", "homelab", "om");
        assertThat(settings.sections()).allMatch(SectionSetting::visible);
        assertThat(settings.features()).containsOnlyKeys("terminal", "robots", "overclock", "game", "outages", "deploys",
                "uptime", "visitors");
        assertThat(settings.features()).allSatisfy((name, on) -> assertThat(on).as(name).isTrue());
        assertThat(settings.situation()).isEqualTo(new Situation(SituationType.JOB_SEEKING, null, null, null));
        assertThat(settings.theme()).isEqualTo(new Theme(ThemeMode.AUTO, null));
        assertThat(settings.figure()).isEqualTo(new Figure("AUTO", "AUTO", "AUTO", "AUTO", "NONE", "bob", "pop"));
        assertThat(settings.weather().enabled()).isTrue();
    }

    @Test
    void aSectionThatIsNotMentionedGoesLast() {
        SiteSettings settings = withSections(List.of(new SectionSetting("om", false), new SectionSetting("hero", true)));
        assertThat(settings.sections()).extracting(SectionSetting::id).containsExactly("om", "hero", "karta", "projekt", "homelab");
        assertThat(settings.sections().getFirst().visible()).isFalse();
    }

    @Test
    void aFeatureThatIsNotMentionedIsOn() {
        SiteSettings settings = new SiteSettings(null, null, null, Map.of("game", false), null, null, null, null);
        assertThat(settings.features()).containsEntry("game", false).containsEntry("terminal", true).containsEntry("robots", true);
    }

    @Test
    void anEmptyListIsNotTheSameAsTheStandardList() {
        assertThat(new SiteLists(List.of(), null, null).timeline()).isEmpty();
        assertThat(new SiteLists(null, null, null).timeline()).isNull();
    }
}
