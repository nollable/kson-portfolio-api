package nu.kson.portfolio.config;

import org.junit.jupiter.api.Test;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

class ImagePropertiesTest {

    @Test
    void defaultsToDataImagesAndOneDay() {
        ImageProperties props = new ImageProperties(null, null, null);

        assertThat(props.dir()).isEqualTo("data/images");
        assertThat(props.cacheMaxAge()).isEqualTo(Duration.ofDays(1));
        assertThat(props.maxUploadSize()).isEqualTo(org.springframework.util.unit.DataSize.ofMegabytes(5));
    }

    @Test
    void locationIsAnAbsoluteFileUriEndingWithSlash() {
        String location = new ImageProperties("some/dir", null, null).location();

        assertThat(location).startsWith("file:").endsWith("some/dir/");
    }
}
