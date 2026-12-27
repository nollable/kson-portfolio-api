package nu.kson.portfolio.support;

import nu.kson.portfolio.application.jobs.port.out.JobApplicationStore;
import nu.kson.portfolio.domain.jobs.InterviewDetails;
import nu.kson.portfolio.domain.jobs.InterviewReminder;
import nu.kson.portfolio.domain.jobs.JobApplication;
import nu.kson.portfolio.domain.jobs.JobDetails;
import nu.kson.portfolio.domain.jobs.JobEvent;
import nu.kson.portfolio.domain.jobs.JobInterview;
import nu.kson.portfolio.domain.jobs.JobStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/** Enough of the store for the service tests. Reminders are whatever the test puts in {@link #due}. */
public class InMemoryJobApplicationStore implements JobApplicationStore {

    public final List<InterviewReminder> due = new ArrayList<>();
    private final Map<Long, JobDetails> details = new LinkedHashMap<>();
    private final Map<Long, List<JobEvent>> events = new LinkedHashMap<>();
    private final Map<Long, List<JobInterview>> interviews = new LinkedHashMap<>();
    private long nextId = 1;

    @Override
    public List<JobApplication> list() {
        return details.keySet().stream().map(id -> find(id).orElseThrow()).toList();
    }

    @Override
    public Optional<JobApplication> find(long id) {
        if (!details.containsKey(id)) {
            return Optional.empty();
        }
        JobEvent latest = events.get(id).stream()
                .max(Comparator.comparing(JobEvent::on).thenComparing(JobEvent::id)).orElseThrow();
        Set<JobStatus> reached = new HashSet<>();
        events.get(id).forEach(e -> reached.add(e.status()));
        LocalDate repliedOn = events.get(id).stream().filter(e -> e.status().isReply()).map(JobEvent::on)
                .min(Comparator.naturalOrder()).orElse(null);
        return Optional.of(new JobApplication(id, details.get(id), latest.status(), latest.on(), reached, repliedOn,
                Instant.EPOCH, Instant.EPOCH));
    }

    @Override
    public long insert(JobDetails job, Instant at) {
        long id = nextId++;
        details.put(id, job);
        events.put(id, new ArrayList<>());
        interviews.put(id, new ArrayList<>());
        addEvent(id, JobStatus.SENT, job.appliedOn(), null, at);
        return id;
    }

    @Override
    public void insertAll(List<NewApplication> applications, Instant at) {
        for (NewApplication a : applications) {
            long id = insert(a.details(), at);
            if (a.laterStatus() != null) {
                addEvent(id, a.laterStatus(), a.details().appliedOn(), null, at);
            }
        }
    }

    @Override
    public boolean update(long id, JobDetails job, Instant at) {
        return details.replace(id, job) != null;
    }

    @Override
    public boolean delete(long id) {
        return details.remove(id) != null;
    }

    @Override
    public List<JobEvent> events(long id) {
        return List.copyOf(events.get(id));
    }

    @Override
    public void addEvent(long id, JobStatus status, LocalDate on, String note, Instant at) {
        events.get(id).add(new JobEvent(nextId++, status, on, note));
    }

    @Override
    public boolean deleteEvent(long id, long eventId, Instant at) {
        return events.get(id).removeIf(e -> e.id() == eventId);
    }

    @Override
    public List<JobInterview> interviews(long id) {
        return List.copyOf(interviews.get(id));
    }

    @Override
    public Map<Long, Instant> nextInterviews(Instant now) {
        Map<Long, Instant> next = new LinkedHashMap<>();
        interviews.forEach((id, list) -> list.stream().map(i -> i.details().startsAt()).filter(t -> t.isAfter(now))
                .min(Comparator.naturalOrder()).ifPresent(t -> next.put(id, t)));
        return next;
    }

    @Override
    public void addInterview(long id, InterviewDetails interview, Instant at) {
        interviews.get(id).add(new JobInterview(nextId++, interview));
    }

    @Override
    public boolean updateInterview(long id, long interviewId, InterviewDetails interview) {
        return deleteInterview(id, interviewId) && interviews.get(id).add(new JobInterview(interviewId, interview));
    }

    @Override
    public boolean deleteInterview(long id, long interviewId) {
        return interviews.getOrDefault(id, new ArrayList<>()).removeIf(i -> i.id() == interviewId);
    }

    @Override
    public List<InterviewReminder> dueReminders(Instant now) {
        return List.copyOf(due);
    }

    @Override
    public void markReminded(InterviewReminder reminder) {
        due.remove(reminder);
    }
}
