package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.motorcycle.port.in.MotorcycleLogAdminUseCase;
import nu.kson.portfolio.application.motorcycle.port.in.MotorcycleLogAdminUseCase.ImageUse;
import nu.kson.portfolio.application.motorcycle.port.in.MotorcycleLogAdminUseCase.LogDraft;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.project.Slug;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/** Behind Cloudflare Access in production, like the rest of /api/admin. */
@Tag(name = "Admin: Motorcycle log", description = "The build log of a motorcycle")
@RestController
@RequestMapping("/api/admin/motorcycles/{slug}/log")
public class AdminMotorcycleLogController extends MotorcyclePartProblems {

    private final MotorcycleLogAdminUseCase log;

    public AdminMotorcycleLogController(MotorcycleLogAdminUseCase log) {
        this.log = log;
    }

    @Operation(summary = "Add a log entry. The version in the body is ignored")
    @ApiResponse(responseCode = "201", description = "Created")
    @ApiResponse(responseCode = "400", description = "Validation failed, or an image from another motorcycle", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Motorcycle not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LogEntryResponse create(@PathVariable("slug") String slug, @RequestBody LogEntryRequest request) {
        return MotorcycleWebMapper.toLogEntry(log.addEntry(Slug.of(slug), toDraft(request)));
    }

    @Operation(summary = "Update a log entry. Send the version you read")
    @ApiResponse(responseCode = "200", description = "Updated, with the new version")
    @ApiResponse(responseCode = "400", description = "Validation failed, or version missing", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Motorcycle or log entry not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Version conflict: the entry was updated after you read it", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping("/{id}")
    public LogEntryResponse update(@PathVariable("slug") String slug, @PathVariable("id") UUID id,
                                   @RequestBody LogEntryRequest request) {
        if (request.version() == null) {
            throw new DomainValidationException("version", "Version is required when updating a log entry");
        }
        return MotorcycleWebMapper.toLogEntry(
                log.updateEntry(Slug.of(slug), id, toDraft(request), request.version()));
    }

    @Operation(summary = "Delete a log entry. Its images stay in the gallery")
    @ApiResponse(responseCode = "204", description = "Deleted")
    @ApiResponse(responseCode = "404", description = "Motorcycle or log entry not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable("slug") String slug, @PathVariable("id") UUID id) {
        log.deleteEntry(Slug.of(slug), id);
    }

    private static LogDraft toDraft(LogEntryRequest r) {
        List<ImageUse> images = r.images() == null ? List.of()
                : r.images().stream().map(AdminMotorcycleLogController::toImageUse).toList();
        return new LogDraft(r.date(), r.category(), r.title(), r.titleEn(), r.body(), r.bodyEn(), images);
    }

    private static ImageUse toImageUse(LogEntryRequest.Image image) {
        if (image == null || image.imageId() == null) {
            throw new DomainValidationException("images", "Every image needs an imageId");
        }
        return new ImageUse(image.imageId(), image.role(), Boolean.TRUE.equals(image.thumbnail()), image.caption(),
                image.captionEn());
    }
}
