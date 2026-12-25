package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.jobs.port.in.JobApplicationUseCase;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;

/** Behind Cloudflare Access in production, like everything under /api/admin. Changes answer with the saved application. */
@Tag(name = "Admin: Jobs", description = "The owner's job applications, with history and interviews.")
@RestController
@RequestMapping("/api/admin/jobs")
public class AdminJobController {

    private final JobApplicationUseCase jobs;

    public AdminJobController(JobApplicationUseCase jobs) {
        this.jobs = jobs;
    }

    @Operation(summary = "All applications, the latest first, without the ad texts")
    @GetMapping
    public ResponseEntity<List<JobResponse>> list() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(jobs.list().stream().map(view -> JobResponse.from(view, false)).toList());
    }

    @Operation(summary = "One application with its history and interviews")
    @GetMapping("/{id}")
    public ResponseEntity<JobFileResponse> get(@PathVariable("id") long id) {
        return saved(id);
    }

    @Operation(summary = "Add an application. It starts as SENT on the day in appliedOn")
    @PostMapping
    public ResponseEntity<JobFileResponse> create(@RequestBody JobRequest body) {
        long id = jobs.create(body.toDetails());
        return ResponseEntity.created(URI.create("/api/admin/jobs/" + id)).cacheControl(CacheControl.noStore())
                .body(JobFileResponse.from(jobs.get(id)));
    }

    @Operation(summary = "Replace everything but the status and the interviews")
    @PutMapping("/{id}")
    public ResponseEntity<JobFileResponse> update(@PathVariable("id") long id, @RequestBody JobRequest body) {
        jobs.update(id, body.toDetails());
        return saved(id);
    }

    @Operation(summary = "Delete the application with its history and interviews")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable("id") long id) {
        jobs.delete(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Set a new status. The old ones stay in the history")
    @PostMapping("/{id}/status")
    public ResponseEntity<JobFileResponse> setStatus(@PathVariable("id") long id, @RequestBody JobStatusRequest body) {
        jobs.setStatus(id, body.status(), body.on(), body.note());
        return saved(id);
    }

    @Operation(summary = "Remove a status that was set by mistake. The first one cannot be removed")
    @DeleteMapping("/{id}/events/{eventId}")
    public ResponseEntity<JobFileResponse> deleteEvent(@PathVariable("id") long id, @PathVariable("eventId") long eventId) {
        jobs.deleteEvent(id, eventId);
        return saved(id);
    }

    @Operation(summary = "Book an interview. The status becomes INTERVIEW unless it already got further")
    @PostMapping("/{id}/interviews")
    public ResponseEntity<JobFileResponse> addInterview(@PathVariable("id") long id, @RequestBody InterviewRequest body) {
        jobs.addInterview(id, body.toDetails());
        return saved(id);
    }

    @Operation(summary = "Change an interview")
    @PutMapping("/{id}/interviews/{interviewId}")
    public ResponseEntity<JobFileResponse> updateInterview(@PathVariable("id") long id,
                                                           @PathVariable("interviewId") long interviewId,
                                                           @RequestBody InterviewRequest body) {
        jobs.updateInterview(id, interviewId, body.toDetails());
        return saved(id);
    }

    @Operation(summary = "Delete an interview")
    @DeleteMapping("/{id}/interviews/{interviewId}")
    public ResponseEntity<JobFileResponse> deleteInterview(@PathVariable("id") long id,
                                                           @PathVariable("interviewId") long interviewId) {
        jobs.deleteInterview(id, interviewId);
        return saved(id);
    }

    private ResponseEntity<JobFileResponse> saved(long id) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(JobFileResponse.from(jobs.get(id)));
    }
}
