package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import nu.kson.portfolio.application.visitor.port.in.VisitorCountUseCase;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Visitors", description = "Visitor counter for the footer.")
@RestController
@RequestMapping("/api/visitors")
public class VisitorController {

    private final VisitorCountUseCase visitors;

    public VisitorController(VisitorCountUseCase visitors) {
        this.visitors = visitors;
    }

    @Operation(summary = "The visitor count, without counting")
    @GetMapping
    public ResponseEntity<VisitorResponse> current() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(new VisitorResponse(visitors.currentCount()));
    }

    @Operation(summary = "Count the visit, at most once per visitor and day, and return the count. ref is document.referrer, reduced to a host before it is stored. c is the code of a tracked link (kson.nu/?r=volvo), s the browser tab's random session id")
    @PostMapping
    public ResponseEntity<VisitorResponse> register(HttpServletRequest request,
                                                    @RequestParam(value = "ref", required = false) String ref,
                                                    @RequestParam(value = "c", required = false) String campaign,
                                                    @RequestParam(value = "s", required = false) String session) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(new VisitorResponse(visitors.registerVisit(ClientRequests.from(request, ref, campaign, session))));
    }
}
