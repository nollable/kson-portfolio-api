package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.TestcontainersConfiguration;
import nu.kson.portfolio.application.jobs.port.out.JobApplicationStore.NewApplication;
import nu.kson.portfolio.domain.jobs.InterviewDetails;
import nu.kson.portfolio.domain.jobs.InterviewReminder;
import nu.kson.portfolio.domain.jobs.JobApplication;
import nu.kson.portfolio.domain.jobs.JobDetails;
import nu.kson.portfolio.domain.jobs.JobEvent;
import nu.kson.portfolio.domain.jobs.JobStatus;
import nu.kson.portfolio.domain.jobs.WorkMode;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** Against Postgres in Testcontainers. The database is shared, so every test looks only at its own applications. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class JobApplicationJdbcAdapterTest {

    private static final LocalDate DAY = LocalDate.of(2026, 12, 1);
    private static final Instant AT = Instant.parse("2026-12-01T10:00:00Z");

    private final JobApplicationJdbcAdapter store;

    @Autowired
    JobApplicationJdbcAdapterTest(JobApplicationJdbcAdapter store) {
        this.store = store;
    }

    private long simple() {
        return store.insert(JobDetails.of("Acme " + UUID.randomUUID(), null, null, null, DAY), AT);
    }

    @Test
    void everyFieldIsStoredAndReadBack() {
        JobDetails full = new JobDetails("Acme", "Dev", "https://example.com/a", "LinkedIn", DAY, "Kista", WorkMode.ONSITE,
                "Kim", "kim@example.com", "070", List.of("Java", "Spring Boot"), "45 000", "CV 2", "Anteckning", "Annons", "Brev",
                "Ring", DAY.plusDays(3), 5, "acme-dev");
        long id = store.insert(full, AT);
        JobApplication job = store.find(id).orElseThrow();
        assertThat(job.details()).isEqualTo(full);
        assertThat(job.status()).isEqualTo(JobStatus.SENT);
        assertThat(job.statusOn()).isEqualTo(DAY);
        assertThat(job.reached()).containsExactly(JobStatus.SENT);
    }

    @Test
    void theLatestDayDecidesTheStatusAndRemovingItGoesBack() {
        long id = simple();
        store.addEvent(id, JobStatus.REJECTED, DAY.plusDays(9), null, AT);
        store.addEvent(id, JobStatus.INTERVIEW, DAY.plusDays(5), "efterhand", AT);
        assertThat(store.find(id).orElseThrow().status()).isEqualTo(JobStatus.REJECTED);
        assertThat(store.events(id)).extracting(JobEvent::status)
                .containsExactly(JobStatus.SENT, JobStatus.INTERVIEW, JobStatus.REJECTED);

        assertThat(store.deleteEvent(id, store.events(id).getLast().id(), AT)).isTrue();

        JobApplication job = store.find(id).orElseThrow();
        assertThat(job.status()).isEqualTo(JobStatus.INTERVIEW);
        assertThat(job.statusOn()).isEqualTo(DAY.plusDays(5));
        assertThat(job.reached()).containsExactlyInAnyOrder(JobStatus.SENT, JobStatus.INTERVIEW);
    }

    @Test
    void theFirstAnswerDecidesTheDayOfTheReply() {
        long id = simple();
        assertThat(store.find(id).orElseThrow().repliedOn()).isNull();
        store.addEvent(id, JobStatus.GHOSTED, DAY.plusDays(2), null, AT);
        assertThat(store.find(id).orElseThrow().repliedOn()).isNull();
        store.addEvent(id, JobStatus.REJECTED, DAY.plusDays(9), null, AT);
        store.addEvent(id, JobStatus.REPLIED, DAY.plusDays(5), null, AT);
        assertThat(store.find(id).orElseThrow().repliedOn()).isEqualTo(DAY.plusDays(5));
        assertThat(store.list()).filteredOn(a -> a.id() == id).extracting(JobApplication::repliedOn)
                .containsExactly(DAY.plusDays(5));
    }

    @Test
    void changingTheDayMovesTheFirstStatus() {
        long id = simple();
        assertThat(store.update(id, JobDetails.of("Acme", null, null, null, DAY.minusDays(20)), AT)).isTrue();
        assertThat(store.find(id).orElseThrow().statusOn()).isEqualTo(DAY.minusDays(20));
        assertThat(store.update(-1, JobDetails.of("Acme", null, null, null, DAY), AT)).isFalse();
    }

    @Test
    void anImportedStatusComesAfterSent() {
        String company = "Import " + UUID.randomUUID();
        store.insertAll(List.of(new NewApplication(JobDetails.of(company, null, null, null, DAY), JobStatus.REJECTED)), AT);
        JobApplication job = store.list().stream().filter(a -> a.details().company().equals(company)).findFirst().orElseThrow();
        assertThat(job.status()).isEqualTo(JobStatus.REJECTED);
        assertThat(store.events(job.id())).hasSize(2);
    }

    @Test
    void deletingTakesTheHistoryAndInterviewsAlong() {
        long id = simple();
        store.addInterview(id, new InterviewDetails(AT, null, null, null), AT);
        assertThat(store.delete(id)).isTrue();
        assertThat(store.find(id)).isEmpty();
        assertThat(store.events(id)).isEmpty();
        assertThat(store.interviews(id)).isEmpty();
        assertThat(store.delete(id)).isFalse();
    }

    @Test
    void remindsADayAndAnHourBeforeOnceEachAndAgainWhenTheTimeMoves() {
        long id = simple();
        Instant start = AT.plus(Duration.ofDays(5));
        store.addInterview(id, new InterviewDetails(start, "Teknisk", "Teams", null), AT);
        long interview = store.interviews(id).getFirst().id();
        assertThat(store.nextInterviews(AT)).containsEntry(id, start);
        assertThat(due(interview, start.minus(Duration.ofHours(25)))).isEmpty();

        List<InterviewReminder> day = due(interview, start.minus(Duration.ofHours(23)));
        assertThat(day).extracting(InterviewReminder::reminder).containsExactly(InterviewReminder.Kind.DAY_BEFORE);
        store.markReminded(day.getFirst());
        assertThat(due(interview, start.minus(Duration.ofHours(22)))).isEmpty();

        List<InterviewReminder> hour = due(interview, start.minus(Duration.ofMinutes(50)));
        assertThat(hour).extracting(InterviewReminder::reminder).containsExactly(InterviewReminder.Kind.HOUR_BEFORE);
        store.markReminded(hour.getFirst());
        assertThat(due(interview, start.minus(Duration.ofMinutes(40)))).isEmpty();

        Instant moved = start.plus(Duration.ofDays(2));
        store.updateInterview(id, interview, new InterviewDetails(moved, "Teknisk", "Teams", null));
        assertThat(due(interview, moved.minus(Duration.ofHours(23)))).hasSize(1);
    }

    @Test
    void anInterviewBookedTheSameDayOnlyGetsTheLastReminder() {
        long id = simple();
        Instant start = AT.plus(Duration.ofHours(6));
        store.addInterview(id, new InterviewDetails(start, null, null, null), AT);
        long interview = store.interviews(id).getFirst().id();
        assertThat(due(interview, AT.plusSeconds(60))).isEmpty();
        assertThat(due(interview, start.minus(Duration.ofMinutes(30)))).hasSize(1);
    }

    private List<InterviewReminder> due(long interview, Instant now) {
        return store.dueReminders(now).stream().filter(r -> r.interviewId() == interview).toList();
    }
}
