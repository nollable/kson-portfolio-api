package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.stats.port.in.StatsQueryUseCase;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Behind Cloudflare Access in production, like everything under /api/admin. */
@Tag(name = "Admin: Stats", description = "Visit and click statistics.")
@RestController
@RequestMapping("/api/admin/stats")
public class AdminStatsController {

    private final StatsQueryUseCase stats;

    public AdminStatsController(StatsQueryUseCase stats) {
        this.stats = stats;
    }

    @Operation(summary = "Statistics for the last days, today included")
    @GetMapping
    public ResponseEntity<StatsResponse> summary(@RequestParam(name = "days", defaultValue = "30") int days) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(StatsWebMapper.toResponse(stats.summary(days)));
    }

    @Operation(summary = "The latest visits, one per visitor and day, newest first")
    @GetMapping("/recent")
    public ResponseEntity<List<RecentVisitResponse>> recent(@RequestParam(name = "limit", defaultValue = "50") int limit) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(stats.recent(limit).stream().map(StatsWebMapper::toResponse).toList());
    }
}
