package nu.kson.portfolio.application.jobs;

import nu.kson.portfolio.application.jobs.port.out.JobApplicationStore.NewApplication;
import nu.kson.portfolio.application.jobs.port.out.JobSheetFormat.Row;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.jobs.JobDetails;
import nu.kson.portfolio.domain.jobs.JobStatus;
import nu.kson.portfolio.domain.jobs.WorkMode;

import java.time.DateTimeException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Turns one row into an application. Knows two layouts: the export from admin, and the owner's old sheet, where
 * "Kontaktperson" mostly holds the town and "Svar" the way of working. What fits no field ends up in the notes.
 */
final class JobSheetRowReader {

    private static final LocalDate EXCEL_DAY_ZERO = LocalDate.of(1899, 12, 30);
    private static final Map<String, String> TOWNS = Map.of("sthlm", "Stockholm", "stockholm", "Stockholm",
            "örebro", "Örebro", "kista", "Kista", "eskilstuna", "Eskilstuna", "södermalm", "Södermalm",
            "uppsala", "Uppsala", "göteborg", "Göteborg", "malmö", "Malmö");
    private static final Map<String, WorkMode> MODES = Map.of("på plats", WorkMode.ONSITE, "hybrid", WorkMode.HYBRID,
            "distans", WorkMode.REMOTE);
    private static final Map<String, JobStatus> STATUSES = Map.of("skickad", JobStatus.SENT, "svar", JobStatus.REPLIED,
            "intervju", JobStatus.INTERVIEW, "erbjudande", JobStatus.OFFER, "nej", JobStatus.REJECTED,
            "ghostad", JobStatus.GHOSTED, "tackade nej", JobStatus.WITHDRAWN);

    private final Map<String, String> cells;
    private final List<String> leftovers = new ArrayList<>();

    private JobSheetRowReader(Row row) {
        this.cells = row.cells();
    }

    /** @param fallbackDay used when the row has no date */
    static NewApplication read(Row row, LocalDate fallbackDay) {
        return new JobSheetRowReader(row).read(fallbackDay);
    }

    /** Null when the row has no readable date. */
    static LocalDate day(Row row) {
        return day(first(row.cells(), "ansökningsdatum", "datum"));
    }

    static String company(Row row) {
        return row.cells().get("företag");
    }

    private NewApplication read(LocalDate fallbackDay) {
        LocalDate day = day(first(cells, "ansökningsdatum", "datum"));
        boolean ownExport = cells.containsKey("status");
        JobStatus status = status(cells.get("status"));
        String location = cells.get("ort");
        WorkMode mode = mode(cells.get("arbetsform"));

        String contact = cells.get("kontaktperson");
        if (contact != null && !ownExport) {
            String key = contact.toLowerCase(Locale.ROOT).replace("?", "").strip();
            if (TOWNS.containsKey(key)) {
                location = TOWNS.get(key);
                contact = null;
            } else if (MODES.containsKey(key)) {
                mode = MODES.get(key);
                contact = null;
            } else {
                leftovers.add("Kontaktperson: " + contact);
                contact = null;
            }
        }

        String answer = cells.get("svar");
        if (answer != null) {
            String key = answer.toLowerCase(Locale.ROOT).strip();
            if (MODES.containsKey(key)) {
                mode = MODES.get(key);
            } else if (STATUSES.containsKey(key)) {
                status = STATUSES.get(key);
            } else {
                leftovers.add("Svar: " + answer);
            }
        }

        String email = cells.get("mejl");
        String url = first(cells, "länk", "länkar");
        if (url != null && !url.matches("(?i)https?://.*")) {
            if (url.matches("[^\\s@]+@[^\\s@]+")) {
                email = url;
                url = null;
            } else if (url.matches("(?i)www\\.\\S+")) {
                url = "https://" + url;
            } else {
                leftovers.add("Länk: " + url);
                url = null;
            }
        }
        cells.forEach((header, value) -> {
            if (header.startsWith("kolumn ")) {
                leftovers.add(value);
            }
        });
        String notes = cells.get("anteckningar");
        if (!leftovers.isEmpty()) {
            String extra = String.join("\n", leftovers);
            notes = notes == null ? extra : notes + "\n" + extra;
        }
        return new NewApplication(details(day == null ? fallbackDay : day, location, mode, contact, email, url, notes),
                status == JobStatus.SENT ? null : status);
    }

    private JobDetails details(LocalDate day, String location, WorkMode mode, String contact, String email, String url,
                               String notes) {
        String source = source(first(cells, "källa", "typ av kontakt"));
        try {
            return build(day, location, mode, contact, email, url, source, notes);
        } catch (DomainValidationException e) {
            if (!"url".equals(e.getField())) {
                throw e;
            }
            // Some copied addresses have characters that are not allowed. The text is kept in the notes.
            String kept = "Länk: " + url;
            return build(day, location, mode, contact, email, null, source, notes == null ? kept : notes + "\n" + kept);
        }
    }

    private JobDetails build(LocalDate day, String location, WorkMode mode, String contact, String email, String url,
                             String source, String notes) {
        String technologies = cells.get("tekniker");
        return new JobDetails(cells.get("företag"), cells.get("tjänst"), url, source, day, location, mode, contact,
                email, cells.get("telefon"),
                technologies == null ? List.of() : Arrays.asList(technologies.split(",")), cells.get("lön"),
                cells.get("cv"), notes, cells.get("annonstext"), null, cells.get("nästa steg"),
                day(cells.get("nästa steg datum")), rating(cells.get("intresse")), cells.get("spårbar länk"));
    }

    /** One name per source, however it was spelled. Anything unknown is kept as it is. */
    static String source(String raw) {
        if (raw == null) {
            return null;
        }
        String key = raw.toLowerCase(Locale.ROOT).strip();
        return switch (key) {
            case "linkedin" -> "LinkedIn";
            case "hemsida", "hemsidan", "homepage", "formulär på hemsidan", "företagets hemsida" -> "Företagets hemsida";
            case "indeed" -> "Indeed";
            case "ledigajobb.se", "lediga.jobb.se" -> "ledigajobb.se";
            default -> raw.strip();
        };
    }

    /** Excel's day number, or a date written as 2026-12-25. */
    private static LocalDate day(String value) {
        if (value == null) {
            return null;
        }
        try {
            if (value.matches("\\d+([.]\\d+)?")) {
                return EXCEL_DAY_ZERO.plusDays((long) Double.parseDouble(value));
            }
            return LocalDate.parse(value.length() > 10 ? value.substring(0, 10) : value);
        } catch (DateTimeException e) {
            return null;
        }
    }

    private static Integer rating(String value) {
        return value != null && value.matches("[1-5]([.]0+)?") ? Integer.valueOf(value.substring(0, 1)) : null;
    }

    private static JobStatus status(String value) {
        return value == null ? null : STATUSES.get(value.toLowerCase(Locale.ROOT).strip());
    }

    private static WorkMode mode(String value) {
        return value == null ? null : MODES.get(value.toLowerCase(Locale.ROOT).strip());
    }

    private static String first(Map<String, String> cells, String... headers) {
        return Arrays.stream(headers).map(cells::get).filter(v -> v != null).findFirst().orElse(null);
    }
}
