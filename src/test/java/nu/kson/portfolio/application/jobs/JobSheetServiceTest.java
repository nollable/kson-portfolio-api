package nu.kson.portfolio.application.jobs;

import nu.kson.portfolio.adapter.out.spreadsheet.XlsxJobSheetFormat;
import nu.kson.portfolio.application.jobs.port.in.JobSheetUseCase.ImportResult;
import nu.kson.portfolio.application.jobs.port.out.JobSheetFormat.Row;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.jobs.JobApplication;
import nu.kson.portfolio.domain.jobs.JobDetails;
import nu.kson.portfolio.domain.jobs.JobStatus;
import nu.kson.portfolio.domain.jobs.WorkMode;
import nu.kson.portfolio.support.InMemoryJobApplicationStore;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JobSheetServiceTest {

    private static final LocalDate DAY = LocalDate.of(2026, 12, 1);
    private static final List<String> OLD_HEADERS = List.of("Företag", "Tjänst", "Ansökningsdatum", "Typ av kontakt",
            "Kontaktperson", "Svar", "Länkar");

    private final XlsxJobSheetFormat format = new XlsxJobSheetFormat();
    private final InMemoryJobApplicationStore store = new InMemoryJobApplicationStore();
    private final Clock clock = Clock.fixed(Instant.parse("2026-12-10T10:00:00Z"), ZoneOffset.UTC);
    private final JobSheetService service = new JobSheetService(
            new JobApplicationService(store, clock, ZoneId.of("Europe/Stockholm"), 30), store, format, clock);

    private ImportResult importOld(List<Object>... rows) {
        return service.importSheet(format.write("Blad", OLD_HEADERS, List.of(rows)));
    }

    private static List<Object> row(Object... cells) {
        return Arrays.asList(cells);
    }

    private JobDetails only() {
        assertThat(store.list()).hasSize(1);
        return store.list().getFirst().details();
    }

    @Test
    void readsTheOldSheetWhereTownAndWayOfWorkingAreInOtherColumns() {
        importOld(row("Acme", "Javautvecklare", DAY, "linkedin", "Sthlm", "hybrid", "https://example.com/jobb"));
        JobDetails job = only();
        assertThat(job.company()).isEqualTo("Acme");
        assertThat(job.appliedOn()).isEqualTo(DAY);
        assertThat(job.source()).isEqualTo("LinkedIn");
        assertThat(job.location()).isEqualTo("Stockholm");
        assertThat(job.workMode()).isEqualTo(WorkMode.HYBRID);
        assertThat(job.url()).isEqualTo("https://example.com/jobb");
        assertThat(job.contactName()).isNull();
        assertThat(job.notes()).isNull();
    }

    @Test
    void aNoInTheAnswerColumnBecomesTheStatus() {
        importOld(row("Acme", null, DAY, null, null, "Nej", null));
        JobApplication job = store.list().getFirst();
        assertThat(job.status()).isEqualTo(JobStatus.REJECTED);
        assertThat(job.reached()).contains(JobStatus.SENT, JobStatus.REJECTED);
    }

    @Test
    void linksThatAreNotAddressesAreKeptSomewhereElse() {
        importOld(row("A", null, DAY, null, null, null, "www.example.com"),
                row("B", null, DAY, null, null, null, "jobb@example.com"),
                row("C", null, DAY, null, "projekt", null, "minns inte"));
        assertThat(find("A").url()).isEqualTo("https://www.example.com");
        assertThat(find("B").contactEmail()).isEqualTo("jobb@example.com");
        assertThat(find("C").notes()).contains("Kontaktperson: projekt", "Länk: minns inte");
    }

    @Test
    void aRowWithoutADateGetsTheDayAboveAndIsReported() {
        ImportResult result = importOld(row("A", null, DAY, null, null, null, null), row("B", null, null, null, null, null, null));
        assertThat(find("B").appliedOn()).isEqualTo(DAY);
        assertThat(result.notes()).singleElement().asString().contains("Rad 3", "B");
    }

    @Test
    void importingTheSameFileAgainAddsNothingButTwoEqualRowsAreTwoApplications() {
        byte[] file = format.write("Blad", OLD_HEADERS, List.of(
                row("A", "Dev", DAY, null, null, null, null),
                row("A", "Dev", DAY, null, null, null, null)));
        assertThat(service.importSheet(file)).extracting(ImportResult::imported, ImportResult::skipped).containsExactly(2, 0);
        assertThat(service.importSheet(file)).extracting(ImportResult::imported, ImportResult::skipped).containsExactly(0, 2);
        assertThat(store.list()).hasSize(2);
    }

    @Test
    void theExportCanBeReadBack() {
        long id = store.insert(new JobDetails("Acme", "Dev", "https://example.com", "Indeed", DAY, "Uppsala",
                WorkMode.REMOTE, "Kim", "kim@example.com", "070", List.of("Java", "React"), "45 000", "CV 2", "Hej", null, null,
                "Ring", DAY.plusDays(7), 4, "acme"), clock.instant());
        store.addEvent(id, JobStatus.INTERVIEW, DAY.plusDays(2), null, clock.instant());
        JobDetails before = only();
        byte[] file = service.exportSheet();
        assertThat(format.read(file)).singleElement().extracting(Row::number).isEqualTo(2);

        store.delete(id);
        service.importSheet(file);

        assertThat(only()).isEqualTo(before);
        assertThat(store.list().getFirst().status()).isEqualTo(JobStatus.INTERVIEW);
    }

    @Test
    void aFileThatIsNotASheetIsRefused() {
        assertThatThrownBy(() -> service.importSheet("hej".getBytes())).isInstanceOf(DomainValidationException.class);
        byte[] other = format.write("Blad", List.of("Namn"), List.of(row("A")));
        assertThatThrownBy(() -> service.importSheet(other)).hasMessageContaining("Företag");
    }

    private JobDetails find(String company) {
        return store.list().stream().map(JobApplication::details).filter(d -> d.company().equals(company)).findFirst().orElseThrow();
    }
}
