package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import nu.kson.portfolio.application.stats.port.in.RecordClickUseCase;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Events", description = "Click counting for the statistics.")
@RestController
@RequestMapping("/api/events")
public class EventController {

    private final RecordClickUseCase clicks;

    public EventController(RecordClickUseCase clicks) {
        this.clicks = clicks;
    }

    @Operation(summary = "Count a click, at most once per visitor, target and day")
    @ApiResponse(responseCode = "204", description = "Counted, or ignored as a repeat or a bot")
    @ApiResponse(responseCode = "400", description = "Malformed or untracked target", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PostMapping
    public ResponseEntity<Void> click(@RequestBody ClickRequest body, HttpServletRequest request) {
        clicks.recordClick(body.target(), ClientRequests.from(request));
        return ResponseEntity.noContent().build();
    }
}
