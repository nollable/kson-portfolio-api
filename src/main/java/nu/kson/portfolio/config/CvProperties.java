package nu.kson.portfolio.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.util.unit.DataSize;

/**
 * Where the CV is kept. Locally a folder in the repo (ignored by git), on the Pi a Docker volume.
 *
 * @param dir           the folder that holds cv.pdf
 * @param maxUploadSize the largest CV that is accepted
 */
@ConfigurationProperties("app.cv")
public record CvProperties(String dir, DataSize maxUploadSize) {

    public CvProperties {
        dir = dir == null || dir.isBlank() ? "data/cv" : dir;
        maxUploadSize = maxUploadSize == null ? DataSize.ofMegabytes(5) : maxUploadSize;
    }
}
