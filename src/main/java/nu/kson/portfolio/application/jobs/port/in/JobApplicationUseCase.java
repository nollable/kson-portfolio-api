package nu.kson.portfolio.application.jobs.port.in;

import nu.kson.portfolio.domain.jobs.InterviewDetails;
import nu.kson.portfolio.domain.jobs.JobApplication;
import nu.kson.portfolio.domain.jobs.JobDetails;
import nu.kson.portfolio.domain.jobs.JobEvent;
import nu.kson.portfolio.domain.jobs.JobInterview;
import nu.kson.portfolio.domain.jobs.JobStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** The owner's job applications. Everything with an id throws JobNotFoundException when there is no such row. */
public interface JobApplicationUseCase {

    /** All applications, the latest first. */
    List<JobView> list();

    JobFile get(long id);

    long create(JobDetails details);

    void update(long id, JobDetails details);

    void delete(long id);

    /** Adds the status to the history. on null means today. */
    void setStatus(long id, JobStatus status, LocalDate on, String note);

    /** Removes a status set by mistake. The one before it becomes the current one. The first cannot be removed. */
    void deleteEvent(long id, long eventId);

    /** Also moves the application to INTERVIEW, unless it already got further. */
    void addInterview(long id, InterviewDetails interview);

    void updateInterview(long id, long interviewId, InterviewDetails interview);

    void deleteInterview(long id, long interviewId);

    /**
     * @param status        the status shown, GHOSTED included
     * @param nextInterview the next interview that has not started, or null
     */
    record JobView(JobApplication application, JobStatus status, Instant nextInterview) {
    }

    /** One application with its history, oldest first, and its interviews. */
    record JobFile(JobView view, List<JobEvent> events, List<JobInterview> interviews) {
    }
}
