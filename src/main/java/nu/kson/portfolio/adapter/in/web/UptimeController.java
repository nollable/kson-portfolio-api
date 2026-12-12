package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.homelab.port.in.GetUptimeUseCase;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

@Tag(name = "Homelab", description = "Live status and history from the homelab")
@RestController
@RequestMapping("/api/homelab/uptime")
public class UptimeController {

    private final GetUptimeUseCase uptime;

    public UptimeController(GetUptimeUseCase uptime) {
        this.uptime = uptime;
    }

    @Operation(summary = "Uptime per machine and day, oldest first. days is clamped to 1 to 90")
    @GetMapping
    public ResponseEntity<UptimeResponse> get(@RequestParam(value = "days", defaultValue = "30") int days) {
        UptimeResponse body = new UptimeResponse(uptime.uptime(days).stream()
                .map(n -> new UptimeResponse.Node(n.id(), n.displayName(), n.percent(),
                        n.days().stream().map(d -> new UptimeResponse.Day(d.day(), d.percent())).toList()))
                .toList());
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(Duration.ofMinutes(1))).body(body);
    }
}
