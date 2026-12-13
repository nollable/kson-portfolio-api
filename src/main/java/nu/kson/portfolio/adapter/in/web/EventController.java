package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import nu.kson.portfolio.application.stats.port.in.RecordEventUseCase;
import nu.kson.portfolio.domain.stats.EventType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Events", description = "Clicks, page views and section views for the statistics.")
@RestController
@RequestMapping("/api/events")
public class EventController {

    private final RecordEventUseCase events;

    public EventController(RecordEventUseCase events) {
        this.events = events;
    }

    @Operation(summary = "Count a click, page view or section view, at most once per tab session, target and day")
    @ApiResponse(responseCode = "204", description = "Counted, or ignored as a repeat, a bot or the site owner")
    @ApiResponse(responseCode = "400", description = "Unknown type, or malformed or untracked target", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PostMapping
    public ResponseEntity<Void> record(@RequestBody ClickRequest body, HttpServletRequest request) {
        events.recordEvent(EventType.fromClient(body.type()), body.target(), ClientRequests.from(request, null, null, body.session()));
        return ResponseEntity.noContent().build();
    }
}
