package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.stats.port.in.WeeklyReportUseCase;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/** Behind Cloudflare Access in production, like everything under /api/admin. */
@Tag(name = "Admin: Stats", description = "Visit and click statistics.")
@RestController
@RequestMapping("/api/admin/stats/weekly-report")
public class AdminWeeklyReportController {

    private final WeeklyReportUseCase reports;

    public AdminWeeklyReportController(WeeklyReportUseCase reports) {
        this.reports = reports;
    }

    @Operation(summary = "Mail the report for the last full week now, the same one that goes out on Monday mornings")
    @PostMapping
    public ResponseEntity<Response> send() {
        WeeklyReportUseCase.Result result = reports.sendLastWeek();
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(new Response(result.from(), result.to(), result.sent()));
    }

    /** @param sent false when mail is not configured */
    public record Response(LocalDate from, LocalDate to, boolean sent) {
    }
}
