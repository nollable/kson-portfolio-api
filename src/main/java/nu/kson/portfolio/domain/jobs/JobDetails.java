package nu.kson.portfolio.domain.jobs;

import nu.kson.portfolio.domain.DomainValidationException;

import java.net.URI;
import java.net.URISyntaxException;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Everything the owner writes about an application. Only company and appliedOn are required.
 *
 * @param url      http or https only, since admin shows it as a link
 * @param letter   the cover letter sent with the application
 * @param rating   how interesting the job is, 1 to 5
 * @param linkCode the code of the tracked link sent with the application, kson.nu/?r=code
 */
public record JobDetails(String company, String role, String url, String source, LocalDate appliedOn, String location,
                         WorkMode workMode, String contactName, String contactEmail, String contactPhone,
                         List<String> technologies, String salary, String cvVersion, String notes, String adText, String letter,
                         String nextStep, LocalDate nextStepOn, Integer rating, String linkCode) {

    public static final int MAX_LETTER = 20_000;
    private static final int MAX_TECHNOLOGIES = 20;
    private static final int MAX_TECHNOLOGIES_LENGTH = 500;
    private static final Pattern LINK_CODE = Pattern.compile("^[a-z0-9]+(-[a-z0-9]+)*$");

    public JobDetails {
        company = JobText.optional("company", company, 150);
        if (company == null) {
            throw new DomainValidationException("company", "Company must not be blank");
        }
        if (appliedOn == null) {
            throw new DomainValidationException("appliedOn", "Applied on must not be null");
        }
        role = JobText.optional("role", role, 200);
        url = httpUrl(JobText.optional("url", url, 2000));
        source = JobText.optional("source", source, 100);
        location = JobText.optional("location", location, 100);
        contactName = JobText.optional("contactName", contactName, 150);
        contactEmail = JobText.optional("contactEmail", contactEmail, 254);
        contactPhone = JobText.optional("contactPhone", contactPhone, 50);
        technologies = technologies(technologies);
        salary = JobText.optional("salary", salary, 100);
        cvVersion = JobText.optional("cvVersion", cvVersion, 150);
        notes = JobText.optional("notes", notes, 20_000);
        adText = JobText.optional("adText", adText, 50_000);
        letter = JobText.optional("letter", letter, MAX_LETTER);
        nextStep = JobText.optional("nextStep", nextStep, 200);
        if (rating != null && (rating < 1 || rating > 5)) {
            throw new DomainValidationException("rating", "Rating must be 1 to 5");
        }
        linkCode = JobText.optional("linkCode", linkCode, 32);
        if (linkCode != null && !LINK_CODE.matcher(linkCode).matches()) {
            throw new DomainValidationException("linkCode", "Link code may only have lowercase letters, digits and hyphens");
        }
    }

    /** Only the fields the short form and the import use, the rest empty. */
    public static JobDetails of(String company, String role, String url, String source, LocalDate appliedOn) {
        return new JobDetails(company, role, url, source, appliedOn, null, null, null, null, null, List.of(), null,
                null, null, null, null, null, null, null, null);
    }

    private static String httpUrl(String url) {
        if (url == null) {
            return null;
        }
        try {
            URI uri = new URI(url);
            String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
            if ((scheme.equals("https") || scheme.equals("http")) && uri.getHost() != null) {
                return url;
            }
        } catch (URISyntaxException e) {
            // Falls through to the same error.
        }
        throw new DomainValidationException("url", "Url must be a valid http or https address");
    }

    private static List<String> technologies(List<String> values) {
        if (values == null) {
            return List.of();
        }
        // The comma is what separates them in the database.
        List<String> clean = values.stream().filter(v -> v != null)
                .map(v -> v.replace(',', ' ').strip()).filter(v -> !v.isEmpty()).distinct().toList();
        if (clean.size() > MAX_TECHNOLOGIES || String.join(",", clean).length() > MAX_TECHNOLOGIES_LENGTH) {
            throw new DomainValidationException("technologies", "At most " + MAX_TECHNOLOGIES + " technologies");
        }
        return clean;
    }
}
