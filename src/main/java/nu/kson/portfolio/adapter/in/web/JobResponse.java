package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.jobs.port.in.JobApplicationUseCase.JobView;
import nu.kson.portfolio.domain.jobs.JobDetails;
import nu.kson.portfolio.domain.jobs.JobStatus;
import nu.kson.portfolio.domain.jobs.WorkMode;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/**
 * @param status    the status shown, where an old SENT is GHOSTED
 * @param reached   every status the application has had
 * @param repliedOn the day of the first answer, null without one
 * @param adText    null in the list, like letter, since the texts are long
 */
public record JobResponse(long id, String company, String role, String url, String source, LocalDate appliedOn,
                          String location, WorkMode workMode, String contactName, String contactEmail,
                          String contactPhone, List<String> technologies, String salary, String cvVersion, String notes,
                          String adText, String letter, String nextStep, LocalDate nextStepOn, Integer rating, String linkCode,
                          JobStatus status, LocalDate statusOn, List<JobStatus> reached,
                          LocalDate repliedOn, Instant nextInterview) {

    static JobResponse from(JobView view, boolean withTexts) {
        JobDetails d = view.application().details();
        return new JobResponse(view.application().id(), d.company(), d.role(), d.url(), d.source(), d.appliedOn(),
                d.location(), d.workMode(), d.contactName(), d.contactEmail(), d.contactPhone(), d.technologies(),
                d.salary(), d.cvVersion(), d.notes(), withTexts ? d.adText() : null, withTexts ? d.letter() : null, d.nextStep(), d.nextStepOn(),
                d.rating(), d.linkCode(), view.status(), view.application().statusOn(),
                view.application().reached().stream().sorted().toList(), view.application().repliedOn(),
                view.nextInterview());
    }
}
