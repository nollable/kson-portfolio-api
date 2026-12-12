package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.project.port.in.SuggestFromGitHubUseCase;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The "Hämta från GitHub" button in the admin project form. */
@Tag(name = "Admin: GitHub", description = "Suggest project values from a GitHub repository")
@RestController
@RequestMapping("/api/admin/github")
public class AdminGitHubController {

    private final SuggestFromGitHubUseCase suggestions;

    public AdminGitHubController(SuggestFromGitHubUseCase suggestions) {
        this.suggestions = suggestions;
    }

    @Operation(summary = "Read a public repository and suggest title, slug, summary, tech stack, demo link and image")
    @ApiResponse(responseCode = "200", description = "Suggested values")
    @ApiResponse(responseCode = "400", description = "Not a GitHub repository link", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Repository not found or private", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "502", description = "GitHub could not be reached", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @GetMapping("/suggestion")
    public RepoSuggestionResponse suggestion(@RequestParam("url") String url) {
        return RepoSuggestionResponse.from(suggestions.suggestFromGitHub(url));
    }
}
