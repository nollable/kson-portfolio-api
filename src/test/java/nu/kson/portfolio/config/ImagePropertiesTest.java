package nu.kson.portfolio.config;

import org.junit.jupiter.api.Test;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

class ImagePropertiesTest {

    @Test
    void defaultsToDataImagesAndOneDay() {
        ImageProperties props = new ImageProperties(null, null);

        assertThat(props.dir()).isEqualTo("data/images");
        assertThat(props.cacheMaxAge()).isEqualTo(Duration.ofDays(1));
    }

    @Test
    void locationIsAnAbsoluteFileUriEndingWithSlash() {
        String location = new ImageProperties("some/dir", null).location();

        assertThat(location).startsWith("file:").endsWith("some/dir/");
    }
}
