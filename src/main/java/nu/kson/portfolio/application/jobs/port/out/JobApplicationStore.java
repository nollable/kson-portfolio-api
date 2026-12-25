package nu.kson.portfolio.application.jobs.port.out;

import nu.kson.portfolio.domain.jobs.InterviewDetails;
import nu.kson.portfolio.domain.jobs.InterviewReminder;
import nu.kson.portfolio.domain.jobs.JobApplication;
import nu.kson.portfolio.domain.jobs.JobDetails;
import nu.kson.portfolio.domain.jobs.JobEvent;
import nu.kson.portfolio.domain.jobs.JobInterview;
import nu.kson.portfolio.domain.jobs.JobStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** Methods returning boolean give false when there was no such row. */
public interface JobApplicationStore {

    /** The latest application first. */
    List<JobApplication> list();

    Optional<JobApplication> find(long id);

    /** Stores the application with its first status, SENT on the day it was sent. */
    long insert(JobDetails details, Instant at);

    /** All or nothing. */
    void insertAll(List<NewApplication> applications, Instant at);

    /** Moves the first SENT along if appliedOn changed. */
    boolean update(long id, JobDetails details, Instant at);

    boolean delete(long id);

    /** Oldest first. */
    List<JobEvent> events(long id);

    /** The current status becomes the latest one by day. */
    void addEvent(long id, JobStatus status, LocalDate on, String note, Instant at);

    boolean deleteEvent(long id, long eventId, Instant at);

    /** By start time. */
    List<JobInterview> interviews(long id);

    /** The next interview per application id, for interviews that start after now. */
    Map<Long, Instant> nextInterviews(Instant now);

    void addInterview(long id, InterviewDetails interview, Instant at);

    /** A new start time also resets the reminders. */
    boolean updateInterview(long id, long interviewId, InterviewDetails interview);

    boolean deleteInterview(long id, long interviewId);

    List<InterviewReminder> dueReminders(Instant now);

    void markReminded(InterviewReminder reminder);

    /** @param laterStatus a status after SENT, on the same day, or null */
    record NewApplication(JobDetails details, JobStatus laterStatus) {
    }
}
