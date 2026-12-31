package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.motorcycle.LogEntryVersionConflictException;
import nu.kson.portfolio.application.motorcycle.MotorcyclePartNotFoundException;
import nu.kson.portfolio.domain.DomainValidationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.UncheckedIOException;

/** What the controllers for images, sprite and log have in common. The rest is in {@link ApiExceptionHandler}. */
abstract class MotorcyclePartProblems {

    @ExceptionHandler
    public ResponseEntity<ProblemDetail> handleNotFound(MotorcyclePartNotFoundException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        problem.setTitle("Not found");
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(problem);
    }

    @ExceptionHandler
    public ResponseEntity<ProblemDetail> handleVersionConflict(LogEntryVersionConflictException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
        problem.setTitle("Version conflict");
        if (ex.getCurrentVersion() != null) {
            problem.setProperty("currentVersion", ex.getCurrentVersion());
        }
        return ResponseEntity.status(HttpStatus.CONFLICT).body(problem);
    }

    static byte[] bytes(MultipartFile file) {
        if (file == null) {
            throw new DomainValidationException("file", "No file was sent");
        }
        try {
            return file.getBytes();
        } catch (IOException e) {
            throw new UncheckedIOException("Could not read the uploaded file", e);
        }
    }
}
