package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.cv.port.in.CvQueryUseCase;
import nu.kson.portfolio.domain.cv.Cv;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "CV", description = "The CV visitors can download")
@RestController
@RequestMapping("/api/cv")
public class CvController {

    /** The name the file gets when it is saved. */
    static final String DOWNLOAD_NAME = "Andreas-Karlsson-CV.pdf";

    private final CvQueryUseCase cv;

    public CvController(CvQueryUseCase cv) {
        this.cv = cv;
    }

    @Operation(summary = "The CV as a PDF")
    @ApiResponse(responseCode = "200", description = "The PDF")
    @ApiResponse(responseCode = "404", description = "No CV uploaded")
    @GetMapping
    public ResponseEntity<byte[]> download() {
        Cv current = cv.currentCv();
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.inline().filename(DOWNLOAD_NAME).build().toString())
                .cacheControl(CacheControl.noCache())
                .lastModified(current.updatedAt())
                .body(current.content());
    }

    @Operation(summary = "Whether there is a CV, so the button is only shown when there is")
    @GetMapping("/status")
    public ResponseEntity<CvStatusResponse> status() {
        CvStatusResponse body = cv.cvUpdatedAt()
                .map(at -> new CvStatusResponse(true, at))
                .orElseGet(() -> new CvStatusResponse(false, null));
        return ResponseEntity.ok().cacheControl(CacheControl.noCache()).body(body);
    }
}
