package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.contact.ContactMessageNotFoundException;
import nu.kson.portfolio.application.contact.ContactRateLimitedException;
import nu.kson.portfolio.application.contact.HumanVerificationFailedException;
import nu.kson.portfolio.application.cv.CvNotFoundException;
import nu.kson.portfolio.application.jobs.JobNotFoundException;
import nu.kson.portfolio.application.motorcycle.MotorcycleNotFoundException;
import nu.kson.portfolio.application.project.ProjectNotFoundException;
import nu.kson.portfolio.application.project.ProjectVersionConflictException;
import nu.kson.portfolio.application.project.RepoNotFoundException;
import nu.kson.portfolio.application.project.port.out.RepoInfoUnavailableException;
import nu.kson.portfolio.application.project.SlugAlreadyExistsException;
import nu.kson.portfolio.application.site.SiteDraftConflictException;
import nu.kson.portfolio.application.site.SiteVersionInUseException;
import nu.kson.portfolio.application.site.SiteVersionNotFoundException;
import nu.kson.portfolio.domain.DomainValidationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.DatabindException;

import java.util.List;

/**
 * Turns exceptions into {@link ProblemDetail} responses. The base class handles Spring's own errors
 * (malformed JSON, wrong method, ...) with the right 4xx status, so the catch-all below only sees real bugs.
 */
@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(DomainValidationException.class)
    public ResponseEntity<ProblemDetail> handleValidation(DomainValidationException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
        problem.setTitle("Validation failed");
        problem.setProperty("field", ex.getField());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(problem);
    }

    /** JSON with a value of the wrong kind, such as an unknown enum name: the same answer as for a validation error. */
    @Override
    protected ResponseEntity<Object> handleHttpMessageNotReadable(HttpMessageNotReadableException ex, HttpHeaders headers,
                                                                  HttpStatusCode status, WebRequest request) {
        if (ex.getCause() instanceof DatabindException cause && !cause.getPath().isEmpty()) {
            String field = fieldPath(cause.getPath());
            ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, "Invalid value for " + field);
            problem.setTitle("Validation failed");
            problem.setProperty("field", field);
            return handleExceptionInternal(ex, problem, headers, status, request);
        }
        return super.handleHttpMessageNotReadable(ex, headers, status, request);
    }

    /** For example {@code sections[1].visible}. */
    private static String fieldPath(List<JacksonException.Reference> path) {
        StringBuilder field = new StringBuilder();
        for (JacksonException.Reference step : path) {
            if (step.getPropertyName() == null) {
                field.append('[').append(step.getIndex()).append(']');
            } else {
                field.append(field.isEmpty() ? "" : ".").append(step.getPropertyName());
            }
        }
        return field.toString();
    }

    @ExceptionHandler(ProjectNotFoundException.class)
    public ResponseEntity<ProblemDetail> handleNotFound(ProjectNotFoundException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        problem.setTitle("Not found");
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(problem);
    }

    @ExceptionHandler(MotorcycleNotFoundException.class)
    public ResponseEntity<ProblemDetail> handleMotorcycleNotFound(MotorcycleNotFoundException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        problem.setTitle("Not found");
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(problem);
    }

    @ExceptionHandler(SlugAlreadyExistsException.class)
    public ResponseEntity<ProblemDetail> handleConflict(SlugAlreadyExistsException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
        problem.setTitle("Conflict");
        return ResponseEntity.status(HttpStatus.CONFLICT).body(problem);
    }

    @ExceptionHandler(ProjectVersionConflictException.class)
    public ResponseEntity<ProblemDetail> handleVersionConflict(ProjectVersionConflictException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
        problem.setTitle("Version conflict");
        if (ex.getCurrentVersion() != null) {
            problem.setProperty("currentVersion", ex.getCurrentVersion());
        }
        return ResponseEntity.status(HttpStatus.CONFLICT).body(problem);
    }

    @ExceptionHandler(SiteDraftConflictException.class)
    public ResponseEntity<ProblemDetail> handleSiteDraftConflict(SiteDraftConflictException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
        problem.setTitle("Version conflict");
        problem.setProperty("currentVersion", ex.getCurrentVersion());
        return ResponseEntity.status(HttpStatus.CONFLICT).body(problem);
    }

    @ExceptionHandler(SiteVersionNotFoundException.class)
    public ResponseEntity<ProblemDetail> handleSiteVersionNotFound(SiteVersionNotFoundException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        problem.setTitle("Not found");
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(problem);
    }

    @ExceptionHandler(SiteVersionInUseException.class)
    public ResponseEntity<ProblemDetail> handleSiteVersionInUse(SiteVersionInUseException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
        problem.setTitle("Conflict");
        return ResponseEntity.status(HttpStatus.CONFLICT).body(problem);
    }

    @ExceptionHandler(CvNotFoundException.class)
    public ResponseEntity<ProblemDetail> handleCvNotFound(CvNotFoundException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        problem.setTitle("Not found");
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(problem);
    }

    @ExceptionHandler(ContactMessageNotFoundException.class)
    public ResponseEntity<ProblemDetail> handleContactMessageNotFound(ContactMessageNotFoundException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        problem.setTitle("Not found");
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(problem);
    }

    @ExceptionHandler(JobNotFoundException.class)
    public ResponseEntity<ProblemDetail> handleJobNotFound(JobNotFoundException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        problem.setTitle("Not found");
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(problem);
    }

    @ExceptionHandler(RepoNotFoundException.class)
    public ResponseEntity<ProblemDetail> handleRepoNotFound(RepoNotFoundException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        problem.setTitle("Not found");
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(problem);
    }

    /** GitHub's own error (down, rate limit) is logged, the client gets a short message. */
    @ExceptionHandler(RepoInfoUnavailableException.class)
    public ResponseEntity<ProblemDetail> handleRepoUnavailable(RepoInfoUnavailableException ex) {
        log.warn("{}: {}", ex.getMessage(), ex.getCause() == null ? "" : ex.getCause().getMessage());
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_GATEWAY, "GitHub could not be reached. Try again in a while.");
        problem.setTitle("Bad gateway");
        return ResponseEntity.status(HttpStatus.BAD_GATEWAY).body(problem);
    }

    /** Retry-After in whole seconds, rounded up, so the client never retries a moment too early. */
    @ExceptionHandler(ContactRateLimitedException.class)
    public ResponseEntity<ProblemDetail> handleRateLimited(ContactRateLimitedException ex) {
        long seconds = Math.max(1, (ex.getRetryAfter().toMillis() + 999) / 1000);
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS, ex.getMessage());
        problem.setTitle("Too many requests");
        problem.setProperty("retryAfterSeconds", seconds);
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header(HttpHeaders.RETRY_AFTER, String.valueOf(seconds))
                .body(problem);
    }

    @ExceptionHandler(HumanVerificationFailedException.class)
    public ResponseEntity<ProblemDetail> handleHumanVerification(HumanVerificationFailedException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
        problem.setTitle("Verification failed");
        problem.setProperty("field", "turnstile");
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(problem);
    }

    /** Anything else is a bug: log it with the stack trace, and never send its message to the client. */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ProblemDetail> handleUnexpected(Exception ex) {
        log.error("Unexpected error", ex);
        ProblemDetail problem = ProblemDetail.forStatus(HttpStatus.INTERNAL_SERVER_ERROR);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(problem);
    }
}
