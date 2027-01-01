package nu.kson.portfolio.adapter.out.mail;

import jakarta.mail.internet.MimeMessage;
import nu.kson.portfolio.domain.stats.CampaignStats;
import nu.kson.portfolio.domain.stats.DailyCount;
import nu.kson.portfolio.domain.stats.LabelCount;
import nu.kson.portfolio.domain.stats.PeriodTotals;
import nu.kson.portfolio.domain.stats.StatsDetails;
import nu.kson.portfolio.domain.stats.StatsSummary;
import nu.kson.portfolio.domain.stats.WeeklyReport;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.support.StaticListableBeanFactory;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class SmtpWeeklyReportSenderTest {

    private static final LocalDate MONDAY = LocalDate.of(2026, 12, 7);
    private static final String ADMIN = "https://kson.nu/admin/stats";

    private static final class CapturingSender extends JavaMailSenderImpl {
        final List<MimeMessage> sent = new ArrayList<>();

        @Override
        protected void doSend(MimeMessage[] mimeMessages, Object[] originalMessages) {
            sent.addAll(List.of(mimeMessages));
        }
    }

    private final CapturingSender sender = new CapturingSender();

    private SmtpWeeklyReportSender reportSender(ContactMailProperties properties) {
        return new SmtpWeeklyReportSender(
                new StaticListableBeanFactory(Map.of("mailSender", sender)).getBeanProvider(JavaMailSender.class),
                properties, ADMIN);
    }

    private static WeeklyReport report() {
        List<DailyCount> days = new ArrayList<>();
        for (int i = 0; i < 7; i++) {
            days.add(new DailyCount(MONDAY.plusDays(i), i == 2 ? 14 : 4, 1));
        }
        StatsDetails details = new StatsDetails(List.of(), List.of(), List.of(),
                List.of(new LabelCount("Stockholm, SE", 20)),
                List.of(new CampaignStats("seb-ai", 2, Instant.parse("2026-12-09T09:00:00Z"), List.of("Stockholm"),
                        List.of())),
                List.of(), new PeriodTotals(38, 10, 8, 1), new PeriodTotals(19, 3, 2, 0), null, null, List.of());
        StatsSummary summary = new StatsSummary(MONDAY, MONDAY.plusDays(6), days,
                List.of(new LabelCount("contact:cv", 3), new LabelCount("project:kson-rental", 2)),
                List.of(), List.of(), List.of(), List.of(new LabelCount("linkedin.com", 12)), details);
        return new WeeklyReport(MONDAY, MONDAY.plusDays(6), summary, 1234);
    }

    @Test
    void theBodyHasTheKeyFiguresSourcesAndLinks() {
        String body = SmtpWeeklyReportSender.body(report(), ADMIN);
        assertThat(body)
                .startsWith("Vecka 50 (7 dec – 13 dec)")
                .containsPattern("Besökare: +38  \\(\\+100 % mot veckan innan\\)")
                .contains("8 av 38  (21 %)")
                .containsPattern("Kontaktmeddelanden: +1  \\(veckan innan 0\\)")
                .containsPattern("CV-nedladdningar: +3\n")
                .containsPattern("Totalt sedan start: +1 234\n")
                .contains("ons 9 dec, 14 besökare")
                .contains("linkedin.com")
                .contains("CV-nedladdning")
                .contains("seb-ai: 2 besök från Stockholm")
                .endsWith(ADMIN + "\n");
    }

    @Test
    void theSubjectNamesTheWeekAndTheVisitors() {
        assertThat(SmtpWeeklyReportSender.subject(report())).isEqualTo("Vecka 50: 38 besökare");
    }

    @Test
    void sendsToTheContactInbox() throws Exception {
        boolean sent = reportSender(new ContactMailProperties("me@example.com", "kontakt@kson.nu", null, null))
                .send(report());
        assertThat(sent).isTrue();
        assertThat(sender.sent).singleElement().satisfies(m -> {
            assertThat(m.getSubject()).isEqualTo("[kson.nu] Vecka 50: 38 besökare");
            assertThat(m.getAllRecipients()[0].toString()).isEqualTo("me@example.com");
        });
    }

    @Test
    void withoutAddressesNothingIsSent() {
        assertThat(reportSender(new ContactMailProperties(null, null, null, null)).send(report())).isFalse();
        assertThat(sender.sent).isEmpty();
    }

    @Test
    void thousandsAreGroupedWithSpaces() {
        assertThat(SmtpWeeklyReportSender.thousands(7)).isEqualTo("7");
        assertThat(SmtpWeeklyReportSender.thousands(1234)).isEqualTo("1 234");
        assertThat(SmtpWeeklyReportSender.thousands(1234567)).isEqualTo("1 234 567");
    }

    @Test
    void deltaHandlesAnEmptyWeekBefore() {
        assertThat(SmtpWeeklyReportSender.delta(5, 0)).isEqualTo("ny");
        assertThat(SmtpWeeklyReportSender.delta(0, 0)).isEqualTo("±0 %");
        assertThat(SmtpWeeklyReportSender.delta(3, 4)).isEqualTo("−25 %");
    }
}
