package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.motorcycle.port.in.MotorcycleQueryUseCase;
import nu.kson.portfolio.application.project.port.in.ProjectQueryUseCase;
import nu.kson.portfolio.domain.motorcycle.GarageMotorcycle;
import nu.kson.portfolio.domain.motorcycle.Motorcycle;
import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.Slug;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;

/** The sitemap follows the database, so a project or motorcycle added or hidden in admin needs no change in the repo. */
@Tag(name = "Sitemap", description = "Served by nginx as /sitemap.xml")
@RestController
public class SitemapController {

    private static final String SITE = "https://kson.nu";

    private final ProjectQueryUseCase projects;
    private final MotorcycleQueryUseCase motorcycles;

    public SitemapController(ProjectQueryUseCase projects, MotorcycleQueryUseCase motorcycles) {
        this.projects = projects;
        this.motorcycles = motorcycles;
    }

    @Operation(summary = "Sitemap with the home page, the garage and every public project and motorcycle")
    @GetMapping(value = "/api/sitemap.xml", produces = MediaType.APPLICATION_XML_VALUE)
    public String sitemap() {
        StringBuilder xml = new StringBuilder("""
                <?xml version="1.0" encoding="UTF-8"?>
                <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
                  <url><loc>%1$s/</loc></url>
                  <url><loc>%1$s/mc</loc></url>
                """.formatted(SITE));
        for (Project project : projects.listPublicProjects()) {
            xml.append(entry("projects", project.slug(), project.updatedAt()));
        }
        for (GarageMotorcycle garage : motorcycles.listPublicMotorcycles()) {
            Motorcycle motorcycle = garage.motorcycle();
            xml.append(entry("mc", motorcycle.slug(), motorcycle.updatedAt()));
        }
        return xml.append("</urlset>\n").toString();
    }

    /** No XML escaping needed: a Slug only holds a-z, 0-9 and hyphens. */
    private static String entry(String folder, Slug slug, Instant updatedAt) {
        return "  <url><loc>%s/%s/%s</loc><lastmod>%s</lastmod></url>\n".formatted(
                SITE, folder, slug, LocalDate.ofInstant(updatedAt, ZoneOffset.UTC));
    }
}
