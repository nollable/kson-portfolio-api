package nu.kson.portfolio.application.jobs;

import nu.kson.portfolio.application.jobs.port.in.JobApplicationUseCase;
import nu.kson.portfolio.application.jobs.port.out.JobApplicationStore;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.jobs.InterviewDetails;
import nu.kson.portfolio.domain.jobs.JobApplication;
import nu.kson.portfolio.domain.jobs.JobDetails;
import nu.kson.portfolio.domain.jobs.JobEvent;
import nu.kson.portfolio.domain.jobs.JobStatus;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Set;

public class JobApplicationService implements JobApplicationUseCase {

    /** Statuses an added interview moves on from. */
    private static final Set<JobStatus> BEFORE_INTERVIEW = Set.of(JobStatus.SENT, JobStatus.REPLIED, JobStatus.GHOSTED);

    private final JobApplicationStore store;
    private final Clock clock;
    private final ZoneId zone;
    private final int ghostAfterDays;

    public JobApplicationService(JobApplicationStore store, Clock clock, ZoneId zone, int ghostAfterDays) {
        this.store = store;
        this.clock = clock;
        this.zone = zone;
        this.ghostAfterDays = ghostAfterDays;
    }

    @Override
    public List<JobView> list() {
        Map<Long, Instant> next = store.nextInterviews(clock.instant());
        LocalDate today = today();
        return store.list().stream().map(a -> view(a, today, next)).toList();
    }

    @Override
    public JobFile get(long id) {
        JobApplication application = find(id);
        return new JobFile(view(application, today(), store.nextInterviews(clock.instant())),
                store.events(id), store.interviews(id));
    }

    @Override
    public long create(JobDetails details) {
        return store.insert(details, clock.instant());
    }

    @Override
    public void update(long id, JobDetails details) {
        require(store.update(id, details, clock.instant()), "application", id);
    }

    @Override
    public void delete(long id) {
        require(store.delete(id), "application", id);
    }

    @Override
    public void setStatus(long id, JobStatus status, LocalDate on, String note) {
        if (status == null) {
            throw new DomainValidationException("status", "Status must not be null");
        }
        JobApplication application = find(id);
        LocalDate day = on == null ? today() : on;
        if (day.isBefore(application.details().appliedOn())) {
            throw new DomainValidationException("on", "The day must not be before the application was sent");
        }
        String checked = new JobEvent(0, status, day, note).note();
        store.addEvent(id, status, day, checked, clock.instant());
    }

    @Override
    public void deleteEvent(long id, long eventId) {
        find(id);
        List<JobEvent> events = store.events(id);
        if (!events.isEmpty() && events.getFirst().id() == eventId) {
            throw new DomainValidationException("event", "The first status cannot be removed");
        }
        require(store.deleteEvent(id, eventId, clock.instant()), "event", eventId);
    }

    @Override
    public void addInterview(long id, InterviewDetails interview) {
        JobApplication application = find(id);
        store.addInterview(id, interview, clock.instant());
        if (BEFORE_INTERVIEW.contains(application.status())) {
            LocalDate applied = application.details().appliedOn();
            LocalDate day = today().isBefore(applied) ? applied : today();
            store.addEvent(id, JobStatus.INTERVIEW, day, null, clock.instant());
        }
    }

    @Override
    public void updateInterview(long id, long interviewId, InterviewDetails interview) {
        require(store.updateInterview(id, interviewId, interview), "interview", interviewId);
    }

    @Override
    public void deleteInterview(long id, long interviewId) {
        require(store.deleteInterview(id, interviewId), "interview", interviewId);
    }

    private JobView view(JobApplication a, LocalDate today, Map<Long, Instant> next) {
        return new JobView(a, a.statusAt(today, ghostAfterDays), next.get(a.id()));
    }

    private JobApplication find(long id) {
        return store.find(id).orElseThrow(() -> new JobNotFoundException("application", id));
    }

    private LocalDate today() {
        return LocalDate.ofInstant(clock.instant(), zone);
    }

    private static void require(boolean found, String what, long id) {
        if (!found) {
            throw new JobNotFoundException(what, id);
        }
    }
}
