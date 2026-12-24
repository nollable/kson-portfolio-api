package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.project.port.in.ProjectQueryUseCase;
import nu.kson.portfolio.domain.project.Project;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.ZoneOffset;

/** The sitemap follows the database, so a project added or hidden in admin needs no change in the repo. */
@Tag(name = "Sitemap", description = "Served by nginx as /sitemap.xml")
@RestController
public class SitemapController {

    private static final String SITE = "https://kson.nu";

    private final ProjectQueryUseCase projects;

    public SitemapController(ProjectQueryUseCase projects) {
        this.projects = projects;
    }

    @Operation(summary = "Sitemap with the home page and every public project")
    @GetMapping(value = "/api/sitemap.xml", produces = MediaType.APPLICATION_XML_VALUE)
    public String sitemap() {
        StringBuilder xml = new StringBuilder("""
                <?xml version="1.0" encoding="UTF-8"?>
                <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
                  <url><loc>%s/</loc></url>
                """.formatted(SITE));
        for (Project project : projects.listPublicProjects()) {
            // No XML escaping needed: a Slug only holds a-z, 0-9 and hyphens.
            xml.append("  <url><loc>%s/projects/%s</loc><lastmod>%s</lastmod></url>\n".formatted(
                    SITE, project.slug(), LocalDate.ofInstant(project.updatedAt(), ZoneOffset.UTC)));
        }
        return xml.append("</urlset>\n").toString();
    }
}
