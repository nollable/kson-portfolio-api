package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.TestcontainersConfiguration;
import nu.kson.portfolio.application.site.SiteService;
import nu.kson.portfolio.domain.site.DeployView;
import nu.kson.portfolio.domain.site.Figure;
import nu.kson.portfolio.domain.site.GarageSettings;
import nu.kson.portfolio.domain.site.GarageStyle;
import nu.kson.portfolio.domain.site.GarageView;
import nu.kson.portfolio.domain.site.HomelabSettings;
import nu.kson.portfolio.domain.site.HomelabView;
import nu.kson.portfolio.domain.site.SectionSetting;
import nu.kson.portfolio.domain.site.SiteLists;
import nu.kson.portfolio.domain.site.SiteSettings;
import nu.kson.portfolio.domain.site.SiteVersion;
import nu.kson.portfolio.domain.site.Situation;
import nu.kson.portfolio.domain.site.SituationType;
import nu.kson.portfolio.domain.site.Theme;
import nu.kson.portfolio.domain.site.ThemeMode;
import nu.kson.portfolio.domain.site.TimelineItem;
import nu.kson.portfolio.domain.site.Translated;
import nu.kson.portfolio.domain.site.Weather;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;

import static nu.kson.portfolio.support.TestSiteSettings.titled;
import static org.assertj.core.api.Assertions.assertThat;

/** Against Postgres in Testcontainers. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class SiteJdbcAdapterTest {

    private static final Instant NOW = Instant.parse("2026-01-01T10:00:00Z");

    private final SiteJdbcAdapter store;
    private final JdbcClient jdbc;

    @Autowired
    SiteJdbcAdapterTest(SiteJdbcAdapter store, JdbcClient jdbc) {
        this.store = store;
        this.jdbc = jdbc;
    }

    @BeforeEach
    void emptyTables() {
        jdbc.sql("truncate site_version restart identity").update();
        jdbc.sql("update site_draft set content = null, name = null, version = 0, updated_at = null").update();
    }

    private void insertPublished(String json) {
        jdbc.sql("insert into site_version (content, published_at) values (cast(:json as jsonb), now())").param("json", json).update();
    }

    @Test
    void startsWithoutDraftAndVersions() {
        assertThat(store.draft().settings()).isNull();
        assertThat(store.draft().version()).isZero();
        assertThat(store.latestPublished()).isEmpty();
        assertThat(store.versions()).isEmpty();
    }

    @Test
    void everySettingIsReadBackAsItWasSaved() {
        Translated text = new Translated("Räksmörgås <b>", "Hi");
        SiteSettings settings = new SiteSettings(Map.of("hero.title", text),
                new SiteLists(List.of(new TimelineItem(text, text, text)), List.of(), null),
                List.of(new SectionSetting("om", false)), Map.of("terminal", false),
                new Situation(SituationType.VACATION, LocalDate.of(2026, 7, 1), SituationType.CUSTOM, text),
                new Theme(ThemeMode.NEUTRAL, null), new Figure("NONE", null, null, null, null, null, null), new Weather(false),
                new GarageSettings(GarageView.ROOM, GarageStyle.BRICK, false, Map.of("sofa", false)),
                new HomelabSettings(HomelabView.RACK, DeployView.PIPELINE, true));

        assertThat(store.saveDraft(settings, 0, NOW)).isTrue();

        assertThat(store.draft().settings()).isEqualTo(settings);
        assertThat(store.draft().version()).isEqualTo(1);
        assertThat(store.draft().updatedAt()).isEqualTo(NOW);
    }

    @Test
    void savingWithAnOldVersionChangesNothing() {
        store.saveDraft(titled("Flik 1"), 0, NOW);
        assertThat(store.saveDraft(titled("Flik 2"), 0, NOW)).isFalse();
        assertThat(store.draft().settings()).isEqualTo(titled("Flik 1"));
    }

    @Test
    void clearingWithAnOldVersionChangesNothing() {
        store.saveDraft(titled("Utkast"), 0, NOW);
        assertThat(store.clearDraft(0, NOW)).isFalse();
        assertThat(store.draft().settings()).isNotNull();
    }

    @Test
    void publishingMovesTheDraftToTheHistory() {
        store.saveDraft(titled("Ny"), 0, NOW);
        assertThat(store.publishDraft(1, "Ny rubrik", NOW)).isTrue();
        assertThat(store.draft().settings()).isNull();
        assertThat(store.draft().version()).isEqualTo(2);
        assertThat(store.latestPublished()).contains(titled("Ny"));
        assertThat(store.versions()).containsExactly(new SiteVersion(1, NOW, null, "Ny rubrik"));
    }

    @Test
    void publishingWithAnOldVersionAddsNothing() {
        store.saveDraft(titled("Ett"), 0, NOW);
        store.saveDraft(titled("Två"), 1, NOW);
        assertThat(store.publishDraft(1, null, NOW)).isFalse();
        assertThat(store.versions()).isEmpty();
        assertThat(store.draft().settings()).isEqualTo(titled("Två"));
    }

    @Test
    void theHistoryKeepsOldVersionsAsTheyWere() {
        store.saveDraft(titled("Ett"), 0, NOW);
        store.publishDraft(1, null, NOW);
        store.saveDraft(titled("Två"), 2, NOW);
        store.publishDraft(3, null, NOW);
        assertThat(store.versions()).extracting(SiteVersion::id).containsExactly(2L, 1L);
        assertThat(store.published(1)).contains(titled("Ett"));
        assertThat(store.latestPublished()).contains(titled("Två"));
    }

    /** What a document saved before the later parts of the plan looks like. */
    @Test
    void anOldDocumentWithoutLaterFieldsGetsTheStandardValues() {
        insertPublished("""
                {"texts": {"hero.title": {"sv": "Gammal"}}, "sections": [{"id": "om"}], "figure": {"head": "NONE"}}""");

        SiteSettings settings = store.latestPublished().orElseThrow();

        SiteSettings defaults = SiteSettings.defaults();
        assertThat(settings.texts()).containsEntry("hero.title", new Translated("Gammal", ""));
        assertThat(settings.sections()).extracting(SectionSetting::id).containsExactly("om", "hero", "karta", "projekt", "homelab");
        assertThat(settings.sections()).allMatch(SectionSetting::visible);
        assertThat(settings.figure()).isEqualTo(new Figure("NONE", "AUTO", "AUTO", "AUTO", "NONE", "bob", "pop"));
        assertThat(settings.lists()).isEqualTo(defaults.lists());
        assertThat(settings.features()).isEqualTo(defaults.features());
        assertThat(settings.situation()).isEqualTo(defaults.situation());
        assertThat(settings.theme()).isEqualTo(defaults.theme());
        assertThat(settings.weather()).isEqualTo(defaults.weather());
        assertThat(settings.homelab()).isEqualTo(new HomelabSettings(HomelabView.GAUGES, DeployView.ROCKETS, false));
    }

    @Test
    void anEmptyDocumentIsTheDefaults() {
        insertPublished("{}");
        assertThat(store.latestPublished()).contains(SiteSettings.defaults());
    }

    @Test
    void aFieldOrChoiceThatNoLongerExistsDoesNotStopTheReading() {
        insertPublished("{\"removed\": 1, \"situation\": {\"type\": \"REMOVED\"}}");
        assertThat(store.latestPublished()).contains(SiteSettings.defaults());
    }

    private void publish(String title) {
        store.saveDraft(titled(title), store.draft().version(), NOW);
        store.publishDraft(store.draft().version(), null, NOW);
    }

    @Test
    void savesTheNameAndCommentOfAVersion() {
        publish("Ett");
        assertThat(store.describeVersion(1, "Semestertemat", "Sol")).isTrue();
        assertThat(store.versions()).containsExactly(new SiteVersion(1, NOW, "Semestertemat", "Sol"));
        assertThat(store.published(1)).contains(titled("Ett"));
    }

    @Test
    void anUnknownVersionCannotBeNamed() {
        assertThat(store.describeVersion(9, "Namn", null)).isFalse();
    }

    @Test
    void deletesAnOlderVersion() {
        publish("Ett");
        publish("Två");
        assertThat(store.deleteVersion(1)).isTrue();
        assertThat(store.versions()).extracting(SiteVersion::id).containsExactly(2L);
    }

    @Test
    void keepsTheNewestVersion() {
        publish("Ett");
        publish("Två");
        assertThat(store.deleteVersion(2)).isFalse();
        assertThat(store.latestPublished()).contains(titled("Två"));
    }

    /** A version from before the garage could be a room, all the way through the service. */
    @Test
    void aVersionFromBeforeTheRoomCanBeReadRestoredAndPublished() {
        insertPublished("""
                {"texts": {"hero.title": {"sv": "Gammal", "en": ""}}, "weather": {"enabled": false}}""");
        SiteService site = new SiteService(store, Clock.fixed(NOW, ZoneOffset.UTC));
        assertThat(site.published().garage()).isEqualTo(SiteSettings.defaults().garage());

        assertThat(site.restore(1, 0).settings().garage().view()).isEqualTo(GarageView.CLASSIC);
        site.publish(1, null);

        assertThat(store.published(2).orElseThrow()).isEqualTo(store.published(1).orElseThrow());
        assertThat(site.published().garage().view()).isEqualTo(GarageView.CLASSIC);
    }

    @Test
    void aDraftFromBeforeTheRoomCanBePublished() {
        jdbc.sql("""
                update site_draft set content = '{"texts": {"hero.title": {"sv": "Gammal"}}}', version = 1""").update();
        SiteService site = new SiteService(store, Clock.fixed(NOW, ZoneOffset.UTC));

        site.publish(1, null);

        assertThat(site.published()).isEqualTo(titled("Gammal"));
        assertThat(site.published().garage().view()).isEqualTo(GarageView.CLASSIC);
    }

    /** A version from before the homelab had several looks, all the way through the service. */
    @Test
    void aVersionFromBeforeTheHomelabViewsCanBeReadRestoredAndPublished() {
        insertPublished("""
                {"texts": {"hero.title": {"sv": "Gammal", "en": ""}}, "garage": {"view": "ROOM"}}""");
        SiteService site = new SiteService(store, Clock.fixed(NOW, ZoneOffset.UTC));
        HomelabSettings standard = new HomelabSettings(HomelabView.GAUGES, DeployView.ROCKETS, false);
        assertThat(site.published().homelab()).isEqualTo(standard);

        assertThat(site.restore(1, 0).settings().homelab()).isEqualTo(standard);
        site.publish(1, null);

        assertThat(store.published(2).orElseThrow()).isEqualTo(store.published(1).orElseThrow());
        assertThat(site.published().homelab()).isEqualTo(standard);
        assertThat(site.published().garage().view()).isEqualTo(GarageView.ROOM);
    }

    @Test
    void aHomelabViewThatNoLongerExistsBecomesTheStandardOne() {
        insertPublished("""
                {"homelab": {"view": "REMOVED", "deployView": "LOG", "visitorsCanSwitch": true}}""");
        assertThat(store.latestPublished().orElseThrow().homelab())
                .isEqualTo(new HomelabSettings(HomelabView.GAUGES, DeployView.LOG, true));
    }

    @Test
    void theNameOfARestoredDraftIsPublishedAlsoAfterSaving() {
        store.restoreDraft(titled("Ett"), "Semestertemat", 0, NOW);
        store.saveDraft(titled("Två"), 1, NOW);
        store.publishDraft(2, null, NOW);
        assertThat(store.versions()).containsExactly(new SiteVersion(1, NOW, "Semestertemat", null));
    }

    @Test
    void clearingTheDraftForgetsTheName() {
        store.restoreDraft(titled("Ett"), "Semestertemat", 0, NOW);
        store.clearDraft(1, NOW);
        publish("Två");
        assertThat(store.versions().getFirst().name()).isNull();
    }

    @Test
    void restoringWithAnOldVersionChangesNothing() {
        store.saveDraft(titled("Utkast"), 0, NOW);
        assertThat(store.restoreDraft(titled("Ett"), "Semestertemat", 0, NOW)).isFalse();
        assertThat(store.draft().settings()).isEqualTo(titled("Utkast"));
    }
}
