package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.site.port.in.SiteQueryUseCase;
import nu.kson.portfolio.domain.site.SiteSettings;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Site", description = "The front page settings that visitors see.")
@RestController
@RequestMapping("/api/site")
public class SiteController {

    private final SiteQueryUseCase site;

    public SiteController(SiteQueryUseCase site) {
        this.site = site;
    }

    /** Not cached, so a published change is visible on the next page load. */
    @Operation(summary = "The published settings, or the standard ones when nothing is published. Never the draft")
    @GetMapping
    public ResponseEntity<SiteSettings> get() {
        return ResponseEntity.ok().cacheControl(CacheControl.noCache()).body(site.published());
    }
}
