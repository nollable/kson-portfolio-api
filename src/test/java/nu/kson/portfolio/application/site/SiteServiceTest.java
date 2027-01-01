package nu.kson.portfolio.application.site;

import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.site.SiteDraft;
import nu.kson.portfolio.domain.site.SiteSettings;
import nu.kson.portfolio.domain.site.SiteVersion;
import nu.kson.portfolio.domain.site.Situation;
import nu.kson.portfolio.domain.site.SituationType;
import nu.kson.portfolio.domain.site.Translated;
import nu.kson.portfolio.support.InMemorySiteStore;
import nu.kson.portfolio.support.MutableClock;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Map;

import static nu.kson.portfolio.support.TestSiteSettings.titled;
import static nu.kson.portfolio.support.TestSiteSettings.withText;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SiteServiceTest {

    private static final Instant NOW = Instant.parse("2026-01-01T10:00:00Z");

    private final SiteService site = new SiteService(new InMemorySiteStore(), Clock.fixed(NOW, ZoneOffset.UTC));

    private void publish(String title) {
        SiteDraft saved = site.saveDraft(titled(title), site.draft().version());
        site.publish(saved.version(), null);
    }

    @Test
    void givesTheDefaultsWhenNothingIsPublished() {
        assertThat(site.published()).isEqualTo(SiteSettings.defaults());
        assertThat(site.draft()).isEqualTo(new SiteDraft(SiteSettings.defaults(), false, 0, null));
    }

    @Test
    void aSavedDraftIsNotPublished() {
        SiteDraft draft = site.saveDraft(titled("Utkast"), 0);
        assertThat(draft).isEqualTo(new SiteDraft(titled("Utkast"), true, 1, NOW));
        assertThat(site.published()).isEqualTo(SiteSettings.defaults());
    }

    @Test
    void publishingMakesTheDraftPublicAndEmptiesIt() {
        site.saveDraft(titled("Ny"), 0);
        SiteDraft after = site.publish(1, " Ny rubrik ");
        assertThat(site.published()).isEqualTo(titled("Ny"));
        assertThat(after.exists()).isFalse();
        assertThat(after.settings()).isEqualTo(titled("Ny"));
        assertThat(site.versions()).containsExactly(new SiteVersion(1, NOW, null, "Ny rubrik"));
    }

    @Test
    void savingAnOldDraftIsAConflict() {
        site.saveDraft(titled("Flik 1"), 0);
        assertThatThrownBy(() -> site.saveDraft(titled("Flik 2"), 0))
                .isInstanceOfSatisfying(SiteDraftConflictException.class, e -> assertThat(e.getCurrentVersion()).isEqualTo(1));
        assertThat(site.draft().settings()).isEqualTo(titled("Flik 1"));
    }

    @Test
    void savingIsAConflictAfterTheDraftWasDiscardedInAnotherTab() {
        site.saveDraft(titled("Utkast"), 0);
        site.discardDraft(1);
        assertThatThrownBy(() -> site.saveDraft(titled("Gammal flik"), 1)).isInstanceOf(SiteDraftConflictException.class);
    }

    @Test
    void publishingAnOldDraftIsAConflict() {
        site.saveDraft(titled("Ett"), 0);
        site.saveDraft(titled("Två"), 1);
        assertThatThrownBy(() -> site.publish(1, null)).isInstanceOf(SiteDraftConflictException.class);
        assertThat(site.versions()).isEmpty();
    }

    @Test
    void discardingAnOldDraftIsAConflict() {
        site.saveDraft(titled("Ett"), 0);
        assertThatThrownBy(() -> site.discardDraft(0)).isInstanceOf(SiteDraftConflictException.class);
        assertThat(site.draft().exists()).isTrue();
    }

    @Test
    void discardingGoesBackToWhatIsPublished() {
        publish("Publicerad");
        SiteDraft saved = site.saveDraft(titled("Utkast"), site.draft().version());
        SiteDraft after = site.discardDraft(saved.version());
        assertThat(after.exists()).isFalse();
        assertThat(after.settings()).isEqualTo(titled("Publicerad"));
    }

    @Test
    void thereMustBeADraftToPublish() {
        assertThatThrownBy(() -> site.publish(0, null))
                .isInstanceOfSatisfying(DomainValidationException.class, e -> assertThat(e.getField()).isEqualTo("draft"));
    }

    @Test
    void rejectsATooLongComment() {
        site.saveDraft(titled("Ny"), 0);
        assertThatThrownBy(() -> site.publish(1, "x".repeat(201)))
                .isInstanceOfSatisfying(DomainValidationException.class, e -> assertThat(e.getField()).isEqualTo("comment"));
    }

    @Test
    void restoringOnlyChangesTheDraft() {
        publish("Ett");
        publish("Två");
        SiteDraft draft = site.restore(1, site.draft().version());
        assertThat(draft.exists()).isTrue();
        assertThat(draft.settings()).isEqualTo(titled("Ett"));
        assertThat(site.published()).isEqualTo(titled("Två"));
    }

    @Test
    void publishingARestoredVersionAddsANewOne() {
        publish("Ett");
        publish("Två");
        SiteDraft draft = site.restore(1, site.draft().version());
        site.publish(draft.version(), null);
        assertThat(site.versions()).extracting(SiteVersion::id).containsExactly(3L, 2L, 1L);
        assertThat(site.published()).isEqualTo(titled("Ett"));
    }

    @Test
    void restoringWithAnOldDraftIsAConflict() {
        publish("Ett");
        assertThatThrownBy(() -> site.restore(1, 0)).isInstanceOf(SiteDraftConflictException.class);
    }

    @Test
    void anUnknownVersionCannotBeRestored() {
        assertThatThrownBy(() -> site.restore(7, 0)).isInstanceOf(SiteVersionNotFoundException.class);
    }

    /** Published in winter time, when Swedish midnight is 23:00 UTC. */
    @Test
    void aCustomSituationIsGoneFromWhatIsPublishedTheDayAfterItsEndDate() {
        MutableClock clock = new MutableClock(NOW);
        SiteService service = new SiteService(new InMemorySiteStore(), clock);
        Situation custom = new Situation(SituationType.CUSTOM, LocalDate.parse("2026-01-10"), SituationType.VACATION,
                new Translated("Hemlig text", ""));
        service.saveDraft(new SiteSettings(null, null, null, null, custom, null, null, null, null, null), 0);
        service.publish(1, null);

        clock.set(Instant.parse("2026-01-10T22:59:59Z"));
        assertThat(service.published().situation()).isEqualTo(custom);

        clock.set(Instant.parse("2026-01-10T23:00:00Z"));
        assertThat(service.published().situation()).isEqualTo(new Situation(SituationType.VACATION, null, null, null));
        assertThat(service.draft().settings()).isEqualTo(service.published());
    }

    /** Visitors only get the line that is shown, but it is there again when that situation is chosen in admin. */
    @Test
    void adminKeepsTheLineOfASituationThatIsNotChosen() {
        publishLineForAnotherSituation();
        assertThat(site.published().texts()).isEmpty();
        assertThat(site.draft().exists()).isFalse();
        assertThat(site.draft().settings().texts()).containsOnlyKeys("situation.EMPLOYED.line");
    }

    @Test
    void aRestoredVersionKeepsTheLineOfASituationThatIsNotChosen() {
        publishLineForAnotherSituation();
        assertThat(site.restore(1, site.draft().version()).settings().texts()).containsOnlyKeys("situation.EMPLOYED.line");
    }

    private void publishLineForAnotherSituation() {
        site.saveDraft(new SiteSettings(Map.of("situation.EMPLOYED.line", new Translated("Hemlig rad", "")), null, null, null,
                new Situation(SituationType.VACATION, null, null, null), null, null, null, null, null), 0);
        site.publish(1, null);
    }

    @Test
    void rejectsACommentWithANulCharacter() {
        site.saveDraft(titled("Ny"), 0);
        assertThatThrownBy(() -> site.publish(1, "a\0b"))
                .isInstanceOfSatisfying(DomainValidationException.class, e -> assertThat(e.getField()).isEqualTo("comment"));
    }

    @Test
    void invalidSettingsAreNotSaved() {
        assertThatThrownBy(() -> site.saveDraft(withText("nope", "x"), 0)).isInstanceOf(DomainValidationException.class);
        assertThat(site.draft().exists()).isFalse();
    }

    @Test
    void aVersionCanBeNamedWithoutChangingWhatItContains() {
        publish("Ett");
        assertThat(site.describe(1, " Semestertemat ", " Sol ")).isEqualTo(new SiteVersion(1, NOW, "Semestertemat", "Sol"));
        assertThat(site.published()).isEqualTo(titled("Ett"));
    }

    @Test
    void aBlankNameAndCommentAreRemoved() {
        publish("Ett");
        site.describe(1, "Namn", "Kommentar");
        assertThat(site.describe(1, " ", null)).isEqualTo(new SiteVersion(1, NOW, null, null));
    }

    @Test
    void rejectsATooLongVersionName() {
        publish("Ett");
        assertThatThrownBy(() -> site.describe(1, "x".repeat(61), null))
                .isInstanceOfSatisfying(DomainValidationException.class, e -> assertThat(e.getField()).isEqualTo("name"));
    }

    @Test
    void namingAnUnknownVersionIsNotFound() {
        assertThatThrownBy(() -> site.describe(9, "Namn", null)).isInstanceOf(SiteVersionNotFoundException.class);
    }

    @Test
    void deletesAnOlderVersion() {
        publish("Ett");
        publish("Två");
        site.delete(1);
        assertThat(site.versions()).extracting(SiteVersion::id).containsExactly(2L);
    }

    @Test
    void theVersionThatVisitorsSeeCannotBeDeleted() {
        publish("Ett");
        assertThatThrownBy(() -> site.delete(1)).isInstanceOf(SiteVersionInUseException.class);
        assertThat(site.published()).isEqualTo(titled("Ett"));
    }

    @Test
    void deletingAnUnknownVersionIsNotFound() {
        assertThatThrownBy(() -> site.delete(9)).isInstanceOf(SiteVersionNotFoundException.class);
    }

    /** Version 1 is "Semestertemat", version 2 has no name. */
    private void publishNamedAndUnnamed() {
        publish("Semester");
        site.describe(1, "Semestertemat", "Sol");
        publish("Vardag");
    }

    @Test
    void theNameFollowsARestoredVersionWhenItIsPublished() {
        publishNamedAndUnnamed();
        SiteDraft restored = site.restore(1, site.draft().version());
        site.publish(restored.version(), null);
        assertThat(site.versions()).extracting(SiteVersion::name).containsExactly("Semestertemat", null, "Semestertemat");
        assertThat(site.versions().getFirst().comment()).isNull();
    }

    @Test
    void theNameStaysWhenTheRestoredDraftIsChanged() {
        publishNamedAndUnnamed();
        site.restore(1, site.draft().version());
        publish("Semester, justerad");
        assertThat(site.versions().getFirst().name()).isEqualTo("Semestertemat");
    }

    @Test
    void discardingTheDraftForgetsTheName() {
        publishNamedAndUnnamed();
        SiteDraft restored = site.restore(1, site.draft().version());
        site.discardDraft(restored.version());
        publish("Nytt");
        assertThat(site.versions().getFirst().name()).isNull();
    }

    @Test
    void restoringAnUnnamedVersionForgetsTheName() {
        publishNamedAndUnnamed();
        SiteDraft restored = site.restore(1, site.draft().version());
        restored = site.restore(2, restored.version());
        site.publish(restored.version(), null);
        assertThat(site.versions().getFirst().name()).isNull();
    }
}
