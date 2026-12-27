package nu.kson.portfolio.domain.jobs;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Set;

/**
 * @param status    the latest status the owner has set
 * @param statusOn  the day of that status
 * @param reached   every status the application has had, for the statistics
 * @param repliedOn the day of the first answer, null without one
 */
public record JobApplication(long id, JobDetails details, JobStatus status, LocalDate statusOn, Set<JobStatus> reached,
                             LocalDate repliedOn, Instant createdAt, Instant updatedAt) {

    public JobApplication {
        reached = Set.copyOf(reached);
    }

    /** SENT becomes GHOSTED once more than ghostAfterDays have passed without another status. */
    public JobStatus statusAt(LocalDate today, int ghostAfterDays) {
        boolean silent = status == JobStatus.SENT && statusOn.plusDays(ghostAfterDays).isBefore(today);
        return silent ? JobStatus.GHOSTED : status;
    }
}
