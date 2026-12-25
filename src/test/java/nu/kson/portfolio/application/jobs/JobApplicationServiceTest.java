package nu.kson.portfolio.application.jobs;

import nu.kson.portfolio.application.jobs.port.out.InterviewNotifier;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.jobs.InterviewDetails;
import nu.kson.portfolio.domain.jobs.InterviewReminder;
import nu.kson.portfolio.domain.jobs.JobDetails;
import nu.kson.portfolio.domain.jobs.JobStatus;
import nu.kson.portfolio.support.InMemoryJobApplicationStore;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JobApplicationServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-10T10:00:00Z");
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 10);

    private final InMemoryJobApplicationStore store = new InMemoryJobApplicationStore();
    private final Clock clock = Clock.fixed(NOW, ZoneOffset.UTC);
    private final JobApplicationService service = new JobApplicationService(store, clock, ZoneId.of("Europe/Stockholm"), 30);

    private long create(LocalDate appliedOn) {
        return service.create(JobDetails.of("Acme", "Dev", null, null, appliedOn));
    }

    private JobStatus status(long id) {
        return service.get(id).view().status();
    }

    @Test
    void anOldApplicationWithoutAnAnswerIsGhostedUntilItGetsOne() {
        long id = create(TODAY.minusDays(40));
        assertThat(status(id)).isEqualTo(JobStatus.GHOSTED);
        service.setStatus(id, JobStatus.REPLIED, null, "Ringde");
        assertThat(status(id)).isEqualTo(JobStatus.REPLIED);
        assertThat(service.get(id).events()).last().satisfies(e -> {
            assertThat(e.on()).isEqualTo(TODAY);
            assertThat(e.note()).isEqualTo("Ringde");
        });
    }

    @Test
    void removingAMistakeBringsBackTheStatusBeforeButTheFirstStays() {
        long id = create(TODAY);
        service.setStatus(id, JobStatus.REJECTED, null, null);
        long mistake = service.get(id).events().getLast().id();
        service.deleteEvent(id, mistake);
        assertThat(status(id)).isEqualTo(JobStatus.SENT);
        long first = service.get(id).events().getFirst().id();
        assertThatThrownBy(() -> service.deleteEvent(id, first)).isInstanceOf(DomainValidationException.class);
    }

    @Test
    void aStatusBeforeTheApplicationWasSentIsRefused() {
        long id = create(TODAY);
        assertThatThrownBy(() -> service.setStatus(id, JobStatus.REPLIED, TODAY.minusDays(1), null))
                .isInstanceOf(DomainValidationException.class);
    }

    @Test
    void bookingAnInterviewMovesTheApplicationButNeverBackwards() {
        InterviewDetails interview = new InterviewDetails(NOW.plusSeconds(86_400), "Teknisk", null, null);
        long sent = create(TODAY);
        service.addInterview(sent, interview);
        assertThat(status(sent)).isEqualTo(JobStatus.INTERVIEW);
        assertThat(service.get(sent).view().nextInterview()).isEqualTo(interview.startsAt());

        long offered = create(TODAY);
        service.setStatus(offered, JobStatus.OFFER, null, null);
        service.addInterview(offered, interview);
        assertThat(status(offered)).isEqualTo(JobStatus.OFFER);
    }

    @Test
    void anUnknownIdIsNotFound() {
        assertThatThrownBy(() -> service.get(99)).isInstanceOf(JobNotFoundException.class);
        assertThatThrownBy(() -> service.delete(99)).isInstanceOf(JobNotFoundException.class);
        assertThatThrownBy(() -> service.setStatus(99, JobStatus.REPLIED, null, null)).isInstanceOf(JobNotFoundException.class);
    }

    @Test
    void aReminderThatFailsIsKeptForTheNextTime() {
        InterviewReminder reminder = new InterviewReminder(1, "Acme", null, null, null, NOW, InterviewReminder.Kind.HOUR_BEFORE);
        store.due.add(reminder);
        assertThat(reminders(true, false).sendDue()).isZero();
        assertThat(store.due).containsExactly(reminder);
        assertThat(reminders(false, true).sendDue()).isZero();
        assertThat(reminders(true, true).sendDue()).isEqualTo(1);
        assertThat(store.due).isEmpty();
    }

    private InterviewReminderService reminders(boolean enabled, boolean works) {
        return new InterviewReminderService(store, new InterviewNotifier() {
            @Override
            public boolean enabled() {
                return enabled;
            }

            @Override
            public boolean remind(InterviewReminder reminder) {
                return works;
            }
        }, clock);
    }
}
