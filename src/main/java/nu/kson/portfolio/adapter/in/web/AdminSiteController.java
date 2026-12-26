package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.site.port.in.SiteAdminUseCase;
import nu.kson.portfolio.domain.site.SiteDraft;
import nu.kson.portfolio.domain.site.SiteSettings;
import nu.kson.portfolio.domain.site.SiteVersion;
import org.springframework.http.CacheControl;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Behind Cloudflare Access in production, like everything under /api/admin. Every change takes the draft version
 * the client read as {@code ?version=} and answers with the new draft, or 409 when it has changed since then.
 */
@Tag(name = "Admin: Site", description = "Edit the front page: draft, publish, history.")
@RestController
@RequestMapping("/api/admin/site")
public class AdminSiteController {

    private final SiteAdminUseCase site;

    public AdminSiteController(SiteAdminUseCase site) {
        this.site = site;
    }

    @Operation(summary = "The draft, or what is published when there is none")
    @GetMapping
    public ResponseEntity<SiteDraftResponse> draft() {
        return answer(site.draft());
    }

    @Operation(summary = "Save the draft. Missing settings get their standard value")
    @ApiResponse(responseCode = "200", description = "Saved, with the new version")
    @ApiResponse(responseCode = "400", description = "Validation failed, see the field property", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "The draft has changed since you read it", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping
    public ResponseEntity<SiteDraftResponse> save(@RequestParam("version") long version, @RequestBody SiteSettings settings) {
        return answer(site.saveDraft(settings, version));
    }

    @Operation(summary = "Discard the draft")
    @DeleteMapping
    public ResponseEntity<SiteDraftResponse> discard(@RequestParam("version") long version) {
        return answer(site.discardDraft(version));
    }

    @Operation(summary = "Publish the draft as a new version")
    @PostMapping("/publish")
    public ResponseEntity<SiteDraftResponse> publish(@RequestParam("version") long version, @RequestBody SitePublishRequest body) {
        return answer(site.publish(version, body.comment()));
    }

    @Operation(summary = "The published versions, newest first")
    @GetMapping("/versions")
    public ResponseEntity<List<SiteVersionResponse>> versions() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(site.versions().stream()
                .map(AdminSiteController::response).toList());
    }

    @Operation(summary = "Copy a published version to the draft. Visitors see it when it is published again")
    @PostMapping("/versions/{id}/restore")
    public ResponseEntity<SiteDraftResponse> restore(@PathVariable("id") long id, @RequestParam("version") long version) {
        return answer(site.restore(id, version));
    }

    @Operation(summary = "Change the name and comment of a published version")
    @ApiResponse(responseCode = "200", description = "Saved")
    @ApiResponse(responseCode = "400", description = "Validation failed, see the field property", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "No such version", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping("/versions/{id}")
    public SiteVersionResponse describe(@PathVariable("id") long id, @RequestBody SiteVersionRequest body) {
        return response(site.describe(id, body.name(), body.comment()));
    }

    @Operation(summary = "Delete a published version for good")
    @ApiResponse(responseCode = "204", description = "Deleted")
    @ApiResponse(responseCode = "404", description = "No such version", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "It is the version visitors see", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @DeleteMapping("/versions/{id}")
    public ResponseEntity<Void> delete(@PathVariable("id") long id) {
        site.delete(id);
        return ResponseEntity.noContent().build();
    }

    private static SiteVersionResponse response(SiteVersion version) {
        return new SiteVersionResponse(version.id(), version.publishedAt(), version.name(), version.comment());
    }

    private static ResponseEntity<SiteDraftResponse> answer(SiteDraft draft) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(SiteDraftResponse.of(draft));
    }
}
