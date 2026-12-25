package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.jobs.JobDetails;
import nu.kson.portfolio.domain.jobs.WorkMode;

import java.time.LocalDate;
import java.util.List;

public record JobRequest(String company, String role, String url, String source, LocalDate appliedOn, String location,
                         WorkMode workMode, String contactName, String contactEmail, String contactPhone,
                         List<String> technologies, String salary, String cvVersion, String notes, String adText, String letter,
                         String nextStep, LocalDate nextStepOn, Integer rating, String linkCode) {

    JobDetails toDetails() {
        return new JobDetails(company, role, url, source, appliedOn, location, workMode, contactName, contactEmail,
                contactPhone, technologies, salary, cvVersion, notes, adText, letter, nextStep, nextStepOn, rating, linkCode);
    }
}
