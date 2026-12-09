package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.project.port.in.ProjectAdminUseCase;
import nu.kson.portfolio.domain.project.Slug;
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
@RestController
@RequestMapping("/api/admin/projects")
public class AdminProjectController {

    private final ProjectAdminUseCase projects;

    public AdminProjectController(ProjectAdminUseCase projects) {
        this.projects = projects;
    }

    @GetMapping
    public List<ProjectResponse> list() {
        return projects.listAllProjects().stream().map(ProjectWebMapper::toResponse).toList();
    }

    @GetMapping("/{slug}")
    public ProjectResponse get(@PathVariable("slug") String slug) {
        return ProjectWebMapper.toResponse(projects.getProject(ProjectWebMapper.toSlug(slug)));
    }

    /** Location points to the admin URL, which also answers for ARCHIVED projects. */
    @PostMapping
    public ResponseEntity<ProjectResponse> create(@RequestBody ProjectRequest request) {
        Slug slug = ProjectWebMapper.toSlug(request.slug());
        ProjectResponse response = ProjectWebMapper.toResponse(projects.createProject(slug, ProjectWebMapper.toDetails(request)));
        return ResponseEntity.created(URI.create("/api/admin/projects/" + slug.value())).body(response);
    }

    @PutMapping("/{slug}")
    public ProjectResponse update(@PathVariable("slug") String slug, @RequestBody ProjectRequest request) {
        return ProjectWebMapper.toResponse(projects.updateProject(ProjectWebMapper.toSlug(slug),
                ProjectWebMapper.toDetails(request), ProjectWebMapper.toExpectedVersion(request)));
    }

    @DeleteMapping("/{slug}")
    public ResponseEntity<Void> delete(@PathVariable("slug") String slug) {
        projects.deleteProject(ProjectWebMapper.toSlug(slug));
        return ResponseEntity.noContent().build();
    }
}
