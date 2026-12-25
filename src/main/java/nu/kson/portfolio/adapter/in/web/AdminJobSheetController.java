package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.jobs.port.in.JobSheetUseCase;
import nu.kson.portfolio.domain.DomainValidationException;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.UncheckedIOException;

/** Behind Cloudflare Access in production, like everything under /api/admin. */
@Tag(name = "Admin: Jobs", description = "The owner's job applications, with history and interviews.")
@RestController
@RequestMapping("/api/admin/job-sheet")
public class AdminJobSheetController {

    private static final MediaType XLSX =
            MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

    private final JobSheetUseCase sheets;

    public AdminJobSheetController(JobSheetUseCase sheets) {
        this.sheets = sheets;
    }

    @Operation(summary = "Import applications from the first sheet of an xlsx file. Rows already stored are skipped")
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public JobImportResponse importSheet(@RequestParam(value = "file", required = false) MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new DomainValidationException("file", "No file was sent");
        }
        try {
            JobSheetUseCase.ImportResult result = sheets.importSheet(file.getBytes());
            return new JobImportResponse(result.imported(), result.skipped(), result.notes());
        } catch (IOException e) {
            throw new UncheckedIOException("Could not read the uploaded file", e);
        }
    }

    @Operation(summary = "All applications as an xlsx file")
    @GetMapping
    public ResponseEntity<byte[]> exportSheet() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .contentType(XLSX)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"ansokningar.xlsx\"")
                .body(sheets.exportSheet());
    }
}
