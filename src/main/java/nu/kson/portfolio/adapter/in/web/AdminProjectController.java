package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.project.port.in.ProjectAdminUseCase;
import nu.kson.portfolio.domain.project.Slug;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;

/** Unprotected in v1: authentication comes in a later phase. Do not deploy publicly before that. */
@Tag(name = "Admin: Projects", description = "Manage projects, hidden included. Behind Cloudflare Access in production.")
@RestController
@RequestMapping("/api/admin/projects")
public class AdminProjectController {

    private final ProjectAdminUseCase projects;

    public AdminProjectController(ProjectAdminUseCase projects) {
        this.projects = projects;
    }

    @Operation(summary = "List all projects, hidden included")
    @GetMapping
    public List<ProjectResponse> list() {
        return projects.listAllProjects().stream().map(ProjectWebMapper::toResponse).toList();
    }

    @Operation(summary = "Get a project, hidden included")
    @ApiResponse(responseCode = "200", description = "The project")
    @ApiResponse(responseCode = "400", description = "Invalid slug", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Project not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @GetMapping("/{slug}")
    public ProjectResponse get(@PathVariable("slug") String slug) {
        return ProjectWebMapper.toResponse(projects.getProject(ProjectWebMapper.toSlug(slug)));
    }

    /** Location points to the admin URL, which also answers for HIDDEN projects. */
    @Operation(summary = "Create a project. The version in the body is ignored")
    @ApiResponse(responseCode = "201", description = "Created, with Location header")
    @ApiResponse(responseCode = "400", description = "Validation failed, see the field property", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Slug already exists", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PostMapping
    public ResponseEntity<ProjectResponse> create(@RequestBody ProjectRequest request) {
        Slug slug = ProjectWebMapper.toSlug(request.slug());
        ProjectResponse response = ProjectWebMapper.toResponse(projects.createProject(slug, ProjectWebMapper.toDetails(request)));
        return ResponseEntity.created(URI.create("/api/admin/projects/" + slug.value())).body(response);
    }

    @Operation(summary = "Update a project. Send the version you read")
    @ApiResponse(responseCode = "200", description = "Updated, with the new version")
    @ApiResponse(responseCode = "400", description = "Validation failed, or version missing", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Project not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Version conflict: someone else updated the project first", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping("/{slug}")
    public ProjectResponse update(@PathVariable("slug") String slug, @RequestBody ProjectRequest request) {
        return ProjectWebMapper.toResponse(projects.updateProject(ProjectWebMapper.toSlug(slug),
                ProjectWebMapper.toDetails(request), ProjectWebMapper.toExpectedVersion(request)));
    }

    @Operation(summary = "Delete a project")
    @ApiResponse(responseCode = "204", description = "Deleted")
    @ApiResponse(responseCode = "400", description = "Invalid slug", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Project not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @DeleteMapping("/{slug}")
    public ResponseEntity<Void> delete(@PathVariable("slug") String slug) {
        projects.deleteProject(ProjectWebMapper.toSlug(slug));
        return ResponseEntity.noContent().build();
    }
}
