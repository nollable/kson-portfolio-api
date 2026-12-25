package nu.kson.portfolio.application.jobs;

import nu.kson.portfolio.application.jobs.port.in.JobApplicationUseCase;
import nu.kson.portfolio.application.jobs.port.in.JobApplicationUseCase.JobView;
import nu.kson.portfolio.application.jobs.port.in.JobSheetUseCase;
import nu.kson.portfolio.application.jobs.port.out.JobApplicationStore;
import nu.kson.portfolio.application.jobs.port.out.JobApplicationStore.NewApplication;
import nu.kson.portfolio.application.jobs.port.out.JobSheetFormat;
import nu.kson.portfolio.application.jobs.port.out.JobSheetFormat.Row;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.jobs.JobDetails;
import nu.kson.portfolio.domain.jobs.JobStatus;
import nu.kson.portfolio.domain.jobs.WorkMode;

import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class JobSheetService implements JobSheetUseCase {

    private static final int MAX_ROWS = 5000;
    private static final List<String> HEADERS = List.of("Företag", "Tjänst", "Ansökningsdatum", "Status", "Statusdatum",
            "Källa", "Ort", "Arbetsform", "Länk", "Kontaktperson", "Mejl", "Telefon", "Tekniker", "Lön", "CV", "Intresse",
            "Nästa steg", "Nästa steg datum", "Spårbar länk", "Anteckningar");

    private final JobApplicationUseCase applications;
    private final JobApplicationStore store;
    private final JobSheetFormat format;
    private final Clock clock;

    public JobSheetService(JobApplicationUseCase applications, JobApplicationStore store, JobSheetFormat format, Clock clock) {
        this.applications = applications;
        this.store = store;
        this.format = format;
        this.clock = clock;
    }

    @Override
    public ImportResult importSheet(byte[] xlsx) {
        List<Row> rows = format.read(xlsx);
        if (rows.size() > MAX_ROWS) {
            throw new DomainValidationException("file", "Filen har fler än " + MAX_ROWS + " rader");
        }
        if (rows.stream().noneMatch(r -> JobSheetRowReader.company(r) != null)) {
            throw new DomainValidationException("file", "Hittar ingen kolumn som heter Företag i första bladet");
        }
        // Counted, not just looked up: the same job can really have been applied for twice on one day.
        Map<List<Object>, Integer> stored = new HashMap<>();
        store.list().forEach(a -> stored.merge(key(a.details()), 1, Integer::sum));

        List<NewApplication> fresh = new ArrayList<>();
        List<String> notes = new ArrayList<>();
        int skipped = 0;
        LocalDate previousDay = null;
        for (Row row : rows) {
            if (JobSheetRowReader.company(row) == null) {
                continue;
            }
            LocalDate day = JobSheetRowReader.day(row);
            if (day == null && previousDay == null) {
                notes.add("Rad " + row.number() + " saknar datum och hoppades över.");
                continue;
            }
            NewApplication application;
            try {
                application = JobSheetRowReader.read(row, previousDay);
            } catch (DomainValidationException e) {
                notes.add("Rad " + row.number() + " hoppades över: " + e.getField() + " är ogiltigt.");
                continue;
            }
            JobDetails details = application.details();
            previousDay = details.appliedOn();
            if (stored.merge(key(details), -1, Integer::sum) >= 0) {
                skipped++;
                continue;
            }
            stored.put(key(details), 0);
            if (day == null) {
                notes.add("Rad " + row.number() + " (" + details.company() + ") saknar datum och fick samma dag som raden ovanför, "
                        + details.appliedOn() + ".");
            }
            fresh.add(application);
        }
        store.insertAll(fresh, clock.instant());
        return new ImportResult(fresh.size(), skipped, notes);
    }

    @Override
    public byte[] exportSheet() {
        return format.write("Ansökningar", HEADERS, applications.list().stream().map(JobSheetService::row).toList());
    }

    private static List<Object> row(JobView view) {
        JobDetails d = view.application().details();
        return Arrays.asList(d.company(), d.role(), d.appliedOn(), label(view.status()), view.application().statusOn(),
                d.source(), d.location(), label(d.workMode()), d.url(), d.contactName(), d.contactEmail(), d.contactPhone(),
                d.technologies().isEmpty() ? null : String.join(", ", d.technologies()), d.salary(), d.cvVersion(),
                d.rating(), d.nextStep(), d.nextStepOn(), d.linkCode(), d.notes());
    }

    private static List<Object> key(JobDetails d) {
        return Arrays.asList(d.company().toLowerCase(), d.role() == null ? null : d.role().toLowerCase(), d.appliedOn());
    }

    private static String label(JobStatus status) {
        return switch (status) {
            case SENT -> "Skickad";
            case REPLIED -> "Svar";
            case INTERVIEW -> "Intervju";
            case OFFER -> "Erbjudande";
            case REJECTED -> "Nej";
            case GHOSTED -> "Ghostad";
            case WITHDRAWN -> "Tackade nej";
        };
    }

    private static String label(WorkMode mode) {
        if (mode == null) {
            return null;
        }
        return switch (mode) {
            case ONSITE -> "På plats";
            case HYBRID -> "Hybrid";
            case REMOTE -> "Distans";
        };
    }
}
