package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.project.port.in.ProjectQueryUseCase;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Tag(name = "Projects", description = "Public projects. Hidden projects are left out, archived ones come last.")
@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    private final ProjectQueryUseCase projects;

    public ProjectController(ProjectQueryUseCase projects) {
        this.projects = projects;
    }

    @Operation(summary = "List public projects in display order")
    @GetMapping
    public List<ProjectResponse> list() {
        return projects.listPublicProjects().stream().map(ProjectWebMapper::toResponse).toList();
    }

    @Operation(summary = "Get a public project")
    @ApiResponse(responseCode = "200", description = "The project")
    @ApiResponse(responseCode = "400", description = "Invalid slug")
    @ApiResponse(responseCode = "404", description = "Missing or hidden")
    @GetMapping("/{slug}")
    public ProjectResponse get(@PathVariable("slug") String slug) {
        return ProjectWebMapper.toResponse(projects.getPublicProject(ProjectWebMapper.toSlug(slug)));
    }
}
