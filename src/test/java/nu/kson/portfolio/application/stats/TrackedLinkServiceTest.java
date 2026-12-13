package nu.kson.portfolio.application.stats;

import nu.kson.portfolio.application.stats.port.out.TrackedLinkStore;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.stats.ClientInfo;
import nu.kson.portfolio.domain.stats.Location;
import nu.kson.portfolio.domain.stats.TrackedLink;
import nu.kson.portfolio.domain.stats.TrackedLinkStats;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TrackedLinkServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-13T12:00:00Z");
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 13);
    private static final ClientInfo CLIENT = new ClientInfo("Linux", "Firefox", "desktop", false);

    /** Like the SQL: one notice per code and day, and a code that is opened gets a row. */
    private static final class FakeStore implements TrackedLinkStore {
        final Map<String, TrackedLink> links = new HashMap<>();
        final Map<String, LocalDate> notified = new HashMap<>();
        final List<String> deleted = new ArrayList<>();

        @Override
        public List<TrackedLinkStats> listWithStats() {
            return links.values().stream().map(l -> new TrackedLinkStats(l, 0, null, List.of(), List.of())).toList();
        }

        @Override
        public void save(TrackedLink link) {
            links.put(link.code(), link);
        }

        @Override
        public void delete(String code) {
            deleted.add(code);
            links.remove(code);
        }

        @Override
        public Optional<TrackedLink> markOpened(String code, LocalDate day, Instant at) {
            TrackedLink link = links.computeIfAbsent(code, c -> new TrackedLink(c, null, null, null, at));
            if (day.equals(notified.put(code, day))) {
                return Optional.empty();
            }
            return Optional.of(link);
        }
    }

    private final FakeStore store = new FakeStore();
    private final List<String> notices = new ArrayList<>();
    private final TrackedLinkService service = new TrackedLinkService(store,
            (link, location) -> notices.add(link.name() + "|" + location.city()), Runnable::run,
            Clock.fixed(NOW, ZoneOffset.UTC));

    private static IdentifiedVisitor visitor(String campaign, LocalDate day) {
        return new IdentifiedVisitor("a".repeat(64), CLIENT, day, NOW, null, campaign, Location.of("SE", null, "Stockholm"));
    }

    @Test
    void savesNotesAndRequiresACompany() {
        service.save("seb-ai", "SEB", "Developer with AI Skills", TODAY);
        assertThat(store.links.get("seb-ai").role()).isEqualTo("Developer with AI Skills");
        assertThatThrownBy(() -> service.save("seb", " ", null, null))
                .isInstanceOf(DomainValidationException.class).hasFieldOrPropertyWithValue("field", "company");
    }

    @Test
    void aLinkSendsOneNoticePerDay() {
        service.save("seb-ai", "SEB", null, null);
        service.visited(visitor("seb-ai", TODAY));
        service.visited(visitor("seb-ai", TODAY));
        service.visited(visitor("seb-ai", TODAY.plusDays(1)));
        assertThat(notices).containsExactly("SEB|Stockholm", "SEB|Stockholm");
    }

    @Test
    void anUnknownCodeIsCreatedAndAVisitWithoutCodeDoesNothing() {
        service.visited(visitor(null, TODAY));
        service.visited(visitor("volvo", TODAY));
        assertThat(store.links).containsOnlyKeys("volvo");
        assertThat(notices).containsExactly("volvo|Stockholm");
    }

    @Test
    void deleteIgnoresMalformedCodes() {
        service.delete("Volvo");
        service.delete("<script>");
        assertThat(store.deleted).containsExactly("volvo");
    }
}
