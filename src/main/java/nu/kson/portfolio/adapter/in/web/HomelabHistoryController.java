package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.homelab.port.in.GetHomelabHistoryUseCase;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

@Tag(name = "Homelab", description = "Live status from Home Assistant, Prometheus and Glances, cached.")
@RestController
@RequestMapping("/api/homelab")
public class HomelabHistoryController {

    private final GetHomelabHistoryUseCase history;

    public HomelabHistoryController(GetHomelabHistoryUseCase history) {
        this.history = history;
    }

    @Operation(summary = "CPU, temperature and memory of the visible machines the last 24 hours, at most 96 points each")
    @GetMapping("/history")
    public ResponseEntity<HomelabHistoryResponse> history() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(1)).cachePublic())
                .body(new HomelabHistoryResponse(history.history().stream()
                        .map(node -> new HomelabHistoryResponse.Node(node.id(), node.displayName(), node.points().stream()
                                .map(p -> new HomelabHistoryResponse.Point(p.at(), p.cpuPercent(), p.tempC(), p.memPercent()))
                                .toList()))
                        .toList()));
    }
}
