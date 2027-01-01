package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.deploy.port.in.GetDeployCalendarUseCase;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

@Tag(name = "Deploys", description = "Latest runs of the deploy workflow on GitHub Actions, cached.")
@RestController
@RequestMapping("/api/deploys")
public class DeployCalendarController {

    private final GetDeployCalendarUseCase calendar;

    public DeployCalendarController(GetDeployCalendarUseCase calendar) {
        this.calendar = calendar;
    }

    @Operation(summary = "Number of deploys per day, the last 140 days in Swedish time")
    @GetMapping("/calendar")
    public ResponseEntity<DeployCalendarResponse> calendar() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(1)).cachePublic())
                .body(new DeployCalendarResponse(calendar.calendar().stream()
                        .map(day -> new DeployCalendarResponse.Day(day.day(), day.count()))
                        .toList()));
    }
}
