package nu.kson.portfolio.application.motorcycle;

import nu.kson.portfolio.domain.motorcycle.LatestLogEntry;
import nu.kson.portfolio.domain.motorcycle.LogCategory;
import nu.kson.portfolio.domain.motorcycle.LogEntry;
import nu.kson.portfolio.domain.project.Slug;
import nu.kson.portfolio.support.InMemoryMotorcycleReader;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;

import static nu.kson.portfolio.support.TestMotorcycles.motorcycle;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MotorcycleServiceTest {

    private final InMemoryMotorcycleReader reader = new InMemoryMotorcycleReader();
    private final MotorcycleService service = new MotorcycleService(reader);

    private static LogEntry log(String title, int day) {
        return new LogEntry(UUID.randomUUID(), LocalDate.of(2026, 1, day), LogCategory.OTHER, title, "", "", "",
                List.of(), 0);
    }

    @Test
    void listsTheGarageBeforeTheSoldOnes() {
        reader.add(motorcycle().sold(2019).withSlug("sold"));
        reader.add(motorcycle().sortOrder(1).withSlug("second"));
        reader.add(motorcycle().sortOrder(0).withSlug("first"));

        assertThat(service.listPublicMotorcycles()).extracting(g -> g.motorcycle().slug().value())
                .containsExactly("first", "second", "sold");
    }

    @Test
    void listLeavesOutHiddenMotorcycles() {
        reader.add(motorcycle().hidden().withSlug("hidden"));
        assertThat(service.listPublicMotorcycles()).isEmpty();
    }

    @Test
    void aHiddenMotorcycleIsNotFound() {
        reader.add(motorcycle().hidden().withSlug("hidden"));
        assertThatThrownBy(() -> service.getPublicMotorcycle(Slug.of("hidden")))
                .isInstanceOf(MotorcycleNotFoundException.class);
    }

    @Test
    void aMissingMotorcycleIsNotFound() {
        assertThatThrownBy(() -> service.getPublicMotorcycle(Slug.of("missing")))
                .isInstanceOf(MotorcycleNotFoundException.class);
    }

    @Test
    void theLogOfAHiddenMotorcycleIsLeftOut() {
        reader.add(motorcycle().hidden().withSlug("hidden"), log("Hemligt", 9));
        reader.add(motorcycle().withSlug("shown"), log("Synligt", 1));

        assertThat(service.latestPublicLogEntries(3)).extracting(LatestLogEntry::title).containsExactly("Synligt");
    }

    @Test
    void aSoldMotorcycleKeepsItsPageAndLog() {
        reader.add(motorcycle().sold(null).withSlug("sold"), log("Ny kedja", 1));

        assertThat(service.getPublicMotorcycle(Slug.of("sold")).log()).hasSize(1);
        assertThat(service.latestPublicLogEntries(3)).hasSize(1);
    }

    @Test
    void neverMoreThanTenLogEntries() {
        reader.add(motorcycle().withSlug("busy"), IntStream.rangeClosed(1, 12)
                .mapToObj(day -> log("Dag " + day, day)).toArray(LogEntry[]::new));

        assertThat(service.latestPublicLogEntries(500)).hasSize(10);
        assertThat(service.latestPublicLogEntries(0)).extracting(LatestLogEntry::title).containsExactly("Dag 12");
    }
}
