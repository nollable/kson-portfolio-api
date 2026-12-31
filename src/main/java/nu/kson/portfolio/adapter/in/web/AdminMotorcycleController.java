package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.motorcycle.MotorcycleVersionConflictException;
import nu.kson.portfolio.application.motorcycle.port.in.MotorcycleAdminUseCase;
import nu.kson.portfolio.domain.project.Slug;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;

@Tag(name = "Admin: Motorcycles", description = "Manage motorcycles, hidden included. Behind Cloudflare Access in production.")
@RestController
@RequestMapping("/api/admin")
public class AdminMotorcycleController {

    private final MotorcycleAdminUseCase motorcycles;

    public AdminMotorcycleController(MotorcycleAdminUseCase motorcycles) {
        this.motorcycles = motorcycles;
    }

    @Operation(summary = "List all motorcycles, hidden included")
    @GetMapping("/motorcycles")
    public List<AdminMotorcycleResponse> list() {
        return motorcycles.listAllMotorcycles().stream().map(AdminMotorcycleWebMapper::toResponse).toList();
    }

    @Operation(summary = "Get a motorcycle, hidden included")
    @ApiResponse(responseCode = "200", description = "The motorcycle")
    @ApiResponse(responseCode = "404", description = "Motorcycle not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @GetMapping("/motorcycles/{slug}")
    public AdminMotorcycleResponse get(@PathVariable("slug") String slug) {
        return AdminMotorcycleWebMapper.toResponse(motorcycles.getMotorcycle(Slug.of(slug)));
    }

    @Operation(summary = "Create a motorcycle, placed last. The version in the body is ignored")
    @ApiResponse(responseCode = "201", description = "Created, with Location header")
    @ApiResponse(responseCode = "400", description = "Validation failed, see the field property", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Slug already exists", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PostMapping("/motorcycles")
    public ResponseEntity<AdminMotorcycleResponse> create(@RequestBody AdminMotorcycleRequest request) {
        Slug slug = Slug.of(request.slug());
        AdminMotorcycleResponse response = AdminMotorcycleWebMapper.toResponse(
                motorcycles.createMotorcycle(slug, AdminMotorcycleWebMapper.toDetails(request)));
        return ResponseEntity.created(URI.create("/api/admin/motorcycles/" + slug.value())).body(response);
    }

    @Operation(summary = "Update a motorcycle. Send the version you read. The slug in the body is ignored")
    @ApiResponse(responseCode = "200", description = "Updated, with the new version")
    @ApiResponse(responseCode = "400", description = "Validation failed, or version missing", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Motorcycle not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Version conflict: it was changed in the meantime", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping("/motorcycles/{slug}")
    public AdminMotorcycleResponse update(@PathVariable("slug") String slug, @RequestBody AdminMotorcycleRequest request) {
        return AdminMotorcycleWebMapper.toResponse(motorcycles.updateMotorcycle(Slug.of(slug),
                AdminMotorcycleWebMapper.toDetails(request), AdminMotorcycleWebMapper.toExpectedVersion(request)));
    }

    @Operation(summary = "Delete a motorcycle with its photos, sprites and log. A sold one is kept with status SOLD instead")
    @ApiResponse(responseCode = "204", description = "Deleted")
    @ApiResponse(responseCode = "404", description = "Motorcycle not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @DeleteMapping("/motorcycles/{slug}")
    public ResponseEntity<Void> delete(@PathVariable("slug") String slug) {
        motorcycles.deleteMotorcycle(Slug.of(slug));
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Change the order. Send the slug of every motorcycle exactly once")
    @ApiResponse(responseCode = "204", description = "Saved")
    @ApiResponse(responseCode = "400", description = "A slug is missing, unknown or listed twice. Nothing was changed", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping("/motorcycle-order")
    public ResponseEntity<Void> changeOrder(@RequestBody MotorcycleOrderRequest request) {
        motorcycles.changeOrder(request.slugs());
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Change who stands where. Send the whole floor: a spot that is left out becomes empty")
    @ApiResponse(responseCode = "204", description = "Saved")
    @ApiResponse(responseCode = "400", description = "A spot or slug is unknown, or the motorcycle is sold or listed twice. Nothing was changed", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping("/motorcycle-spots")
    public ResponseEntity<Void> changeSpots(@RequestBody MotorcycleSpotsRequest request) {
        motorcycles.changeSpots(request.spots());
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(MotorcycleVersionConflictException.class)
    ResponseEntity<ProblemDetail> handleVersionConflict(MotorcycleVersionConflictException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
        problem.setTitle("Version conflict");
        if (ex.getCurrentVersion() != null) {
            problem.setProperty("currentVersion", ex.getCurrentVersion());
        }
        return ResponseEntity.status(HttpStatus.CONFLICT).body(problem);
    }
}
