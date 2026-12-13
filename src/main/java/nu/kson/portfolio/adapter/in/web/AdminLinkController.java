package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.stats.port.in.TrackedLinkUseCase;
import nu.kson.portfolio.domain.stats.TrackedLinkStats;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Behind Cloudflare Access in production, like everything under /api/admin. */
@Tag(name = "Admin: Links", description = "Tracked links (kson.nu/?r=code) for job applications.")
@RestController
@RequestMapping("/api/admin/links")
public class AdminLinkController {

    private final TrackedLinkUseCase links;

    public AdminLinkController(TrackedLinkUseCase links) {
        this.links = links;
    }

    @Operation(summary = "All tracked links with their visits, the latest activity first")
    @GetMapping
    public ResponseEntity<List<TrackedLinkResponse>> list() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(links.list().stream().map(AdminLinkController::toResponse).toList());
    }

    @Operation(summary = "Create the link, or replace its notes")
    @PutMapping("/{code}")
    public ResponseEntity<Void> save(@PathVariable String code, @RequestBody TrackedLinkRequest body) {
        links.save(code, body.company(), body.role(), body.sentOn());
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Remove the link. Its visits stay in the statistics, without the code")
    @DeleteMapping("/{code}")
    public ResponseEntity<Void> delete(@PathVariable String code) {
        links.delete(code);
        return ResponseEntity.noContent().build();
    }

    private static TrackedLinkResponse toResponse(TrackedLinkStats s) {
        return new TrackedLinkResponse(s.link().code(), s.link().company(), s.link().role(), s.link().sentOn(),
                s.link().createdAt(), s.visits(), s.lastVisit(), s.places(),
                s.clicks().stream().map(c -> new StatsResponse.Count(c.label(), c.count())).toList(),
                s.days().stream().map(StatsWebMapper::dayVisits).toList());
    }
}
