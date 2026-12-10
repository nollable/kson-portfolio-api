package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.homelab.port.in.GetHomelabSummaryUseCase;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

@Tag(name = "Homelab", description = "Live status from Home Assistant, Prometheus and Glances, cached.")
@RestController
@RequestMapping("/api/homelab")
public class HomelabController {

    private final GetHomelabSummaryUseCase summaries;
    private final Duration cacheTtl;

    /** Browsers may cache as long as the service does, so max-age follows {@code homelab.cache-ttl}. */
    public HomelabController(GetHomelabSummaryUseCase summaries,
                             @Value("${homelab.cache-ttl:30s}") Duration cacheTtl) {
        this.summaries = summaries;
        this.cacheTtl = cacheTtl;
    }

    @Operation(summary = "Homelab status, sensors, cluster and nodes. Always 200, OFFLINE when sources are down")
    @GetMapping("/summary")
    public ResponseEntity<HomelabSummaryResponse> summary() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(cacheTtl).cachePublic())
                .body(HomelabWebMapper.toResponse(summaries.getSummary()));
    }
}
