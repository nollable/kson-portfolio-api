package nu.kson.portfolio.adapter.out.mail;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import nu.kson.portfolio.application.stats.port.out.WeeklyReportSender;
import nu.kson.portfolio.domain.stats.DayVisits;
import nu.kson.portfolio.domain.stats.LabelCount;
import nu.kson.portfolio.domain.stats.PeriodTotals;
import nu.kson.portfolio.domain.stats.StatsSummary;
import nu.kson.portfolio.domain.stats.WeeklyReport;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.temporal.WeekFields;
import java.util.List;
import java.util.Map;

/**
 * Mails the weekly report as plain text, to the same inbox and from the same sender as the contact
 * messages (contact.mail.*). Without those, or without spring.mail.host, nothing is sent.
 */
@Component
public class SmtpWeeklyReportSender implements WeeklyReportSender {

    /** Written out instead of a Locale, so the text does not change with the JDK's locale data. */
    private static final String[] MONTHS = {"jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt",
            "nov", "dec"};
    private static final String[] WEEKDAYS = {"mån", "tis", "ons", "tor", "fre", "lör", "sön"};
    private static final int TOP = 5;

    /** Readable names for the fixed click targets. project:slug and fun:x are shown as they are. */
    private static final Map<String, String> CLICK_NAMES = Map.of(
            "contact:email", "Mejl",
            "contact:form", "Kontaktformulär",
            "contact:copy-email", "Kopierade mejladressen",
            "contact:linkedin", "LinkedIn",
            "contact:github", "GitHub (kontakt)",
            "contact:cv", "CV-nedladdning",
            "hero:projects", "Se projekten",
            "hero:github", "GitHub (topp)",
            "header:terminal", "Terminalen");

    private final ObjectProvider<JavaMailSender> senders;
    private final ContactMailProperties properties;
    private final String adminUrl;

    public SmtpWeeklyReportSender(ObjectProvider<JavaMailSender> senders, ContactMailProperties properties,
                                  @Value("${stats.weekly-report.admin-url:https://kson.nu/admin/stats}") String adminUrl) {
        this.senders = senders;
        this.properties = properties;
        this.adminUrl = adminUrl;
    }

    @Override
    public boolean send(WeeklyReport report) {
        JavaMailSender sender = senders.getIfAvailable();
        if (!properties.enabled() || sender == null) {
            return false;
        }
        try {
            MimeMessage mime = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mime, false, StandardCharsets.UTF_8.name());
            helper.setFrom(properties.from());
            helper.setTo(properties.to());
            helper.setSubject(properties.subjectPrefix() + subject(report));
            helper.setText(body(report, adminUrl), false);
            sender.send(mime);
            return true;
        } catch (MessagingException | MailException e) {
            throw new IllegalStateException("Could not mail the weekly report", e);
        }
    }

    static String subject(WeeklyReport r) {
        long visits = r.summary().details().current().visits();
        return "Vecka " + week(r.from()) + ": " + visits + " besökare";
    }

    static String body(WeeklyReport r, String adminUrl) {
        StatsSummary s = r.summary();
        PeriodTotals cur = s.details().current();
        PeriodTotals prev = s.details().previous();
        StringBuilder t = new StringBuilder()
                .append("Vecka ").append(week(r.from())).append(" (").append(shortDate(r.from()))
                .append(" – ").append(shortDate(r.to())).append(")\n\n");

        row(t, "Besökare", cur.visits() + "  (" + delta(cur.visits(), prev.visits()) + " mot veckan innan)");
        row(t, "Klickade på något", cur.clickers() + " av " + cur.visits() + "  (" + percent(cur.clickers(), cur.visits()) + ")");
        row(t, "Kontaktmeddelanden", cur.messages() + "  (veckan innan " + prev.messages() + ")");
        row(t, "CV-nedladdningar", String.valueOf(count(s.clicks(), "contact:cv")));
        row(t, "Totalt sedan start", thousands(r.allTimeVisits()));
        DayVisits best = s.days().stream()
                .filter(d -> d.visits() > 0)
                .max((a, b) -> Long.compare(a.visits(), b.visits()))
                .map(d -> new DayVisits(d.day(), d.visits()))
                .orElse(null);
        if (best != null) {
            row(t, "Veckans bästa dag", WEEKDAYS[best.day().getDayOfWeek().getValue() - 1] + " " + shortDate(best.day()) + ", " + best.visits() + " besökare");
        }

        section(t, "Varifrån", s.referrers(), Map.of());
        section(t, "Städer", s.details().cities(), Map.of());
        section(t, "Mest klickat", s.clicks(), CLICK_NAMES);
        if (!s.details().campaigns().isEmpty()) {
            t.append("\nSpårbara länkar\n");
            s.details().campaigns().forEach(c -> t.append("  ").append(c.code()).append(": ").append(c.visits())
                    .append(" besök")
                    .append(c.places().isEmpty() ? "" : " från " + String.join(", ", c.places()))
                    .append('\n'));
        }
        return t.append("\nAllt finns på ").append(adminUrl).append('\n').toString();
    }

    private static void row(StringBuilder t, String label, String value) {
        t.append(String.format("%-20s %s", label + ":", value)).append('\n');
    }

    private static void section(StringBuilder t, String title, List<LabelCount> counts, Map<String, String> names) {
        if (counts.isEmpty()) {
            return;
        }
        t.append('\n').append(title).append('\n');
        counts.stream().limit(TOP).forEach(c -> t.append(String.format("  %-24s %d",
                names.getOrDefault(c.label(), c.label()), c.count())).append('\n'));
    }

    private static long count(List<LabelCount> counts, String label) {
        return counts.stream().filter(c -> c.label().equals(label)).mapToLong(LabelCount::count).sum();
    }

    static String delta(long cur, long prev) {
        if (prev == 0) {
            return cur == 0 ? "±0 %" : "ny";
        }
        long pct = Math.round((cur - prev) * 100.0 / prev);
        return pct == 0 ? "±0 %" : (pct > 0 ? "+" : "−") + Math.abs(pct) + " %";
    }

    private static String percent(long part, long whole) {
        return whole == 0 ? "–" : Math.round(part * 100.0 / whole) + " %";
    }

    private static String shortDate(LocalDate day) {
        return day.getDayOfMonth() + " " + MONTHS[day.getMonthValue() - 1];
    }

    /** 1234 becomes "1 234". */
    static String thousands(long n) {
        String digits = Long.toString(n);
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < digits.length(); i++) {
            if (i > 0 && (digits.length() - i) % 3 == 0) {
                out.append(' ');
            }
            out.append(digits.charAt(i));
        }
        return out.toString();
    }

    private static int week(LocalDate day) {
        return day.get(WeekFields.ISO.weekOfWeekBasedYear());
    }
}
