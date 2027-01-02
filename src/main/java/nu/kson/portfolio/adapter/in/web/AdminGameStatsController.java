package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.stats.port.in.GameStatsQueryUseCase;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Behind Cloudflare Access in production, like everything under /api/admin. */
@Tag(name = "Admin: Stats", description = "Visit and click statistics.")
@RestController
@RequestMapping("/api/admin/stats/games")
public class AdminGameStatsController {

    private final GameStatsQueryUseCase stats;

    public AdminGameStatsController(GameStatsQueryUseCase stats) {
        this.stats = stats;
    }

    @Operation(summary = "How the games were played the last days, today included")
    @GetMapping
    public ResponseEntity<GameStatsResponse> games(@RequestParam(name = "days", defaultValue = "30") int days) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(GameStatsResponse.of(stats.games(days)));
    }
}
