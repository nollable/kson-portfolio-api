package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.cv.port.in.CvAdminUseCase;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.Language;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.UncheckedIOException;

/** Behind Cloudflare Access in production, like the rest of /api/admin. */
@Tag(name = "Admin: CV", description = "Replace or remove the CV")
@RestController
@RequestMapping("/api/admin/cv")
public class AdminCvController {

    private final CvAdminUseCase cv;

    public AdminCvController(CvAdminUseCase cv) {
        this.cv = cv;
    }

    @Operation(summary = "Upload a new CV (PDF, max 5 MB), lang=sv or en. Replaces the old one in that language")
    @ApiResponse(responseCode = "204", description = "Saved")
    @ApiResponse(responseCode = "400", description = "Empty, too big or not a PDF", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Void> upload(@RequestParam(name = "lang", required = false) String lang,
                                       @RequestParam(value = "file", required = false) MultipartFile file) {
        if (file == null) {
            throw new DomainValidationException("file", "No file was sent");
        }
        try {
            cv.uploadCv(Language.of(lang), file.getBytes());
            return ResponseEntity.noContent().build();
        } catch (IOException e) {
            throw new UncheckedIOException("Could not read the uploaded file", e);
        }
    }

    @Operation(summary = "Remove the CV in one language, lang=sv or en. The button on the site disappears when both are gone")
    @ApiResponse(responseCode = "204", description = "Removed, or there was none")
    @DeleteMapping
    public ResponseEntity<Void> delete(@RequestParam(name = "lang", required = false) String lang) {
        cv.deleteCv(Language.of(lang));
        return ResponseEntity.noContent().build();
    }
}
