package nu.kson.portfolio.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.util.unit.DataSize;

import java.nio.file.Path;
import java.time.Duration;

/**
 * Where project images live on disk, and how long browsers may cache them.
 * Locally a folder in the repo, on the Pi a Docker volume. The database only stores the path, e.g. /api/images/projects/kson-rental.webp.
 */
@ConfigurationProperties("app.images")
public record ImageProperties(String dir, Duration cacheMaxAge, DataSize maxUploadSize) {

    public ImageProperties {
        dir = dir == null || dir.isBlank() ? "data/images" : dir;
        cacheMaxAge = cacheMaxAge == null ? Duration.ofDays(1) : cacheMaxAge;
        maxUploadSize = maxUploadSize == null ? DataSize.ofMegabytes(5) : maxUploadSize;
    }


    /** The folder as a Spring resource location: an absolute file: URI that ends with a slash. */
    public String location() {
        String uri = Path.of(dir).toAbsolutePath().normalize().toUri().toString();
        return uri.endsWith("/") ? uri : uri + "/";
    }
}
