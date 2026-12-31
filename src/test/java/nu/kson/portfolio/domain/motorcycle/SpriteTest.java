package nu.kson.portfolio.domain.motorcycle;

import nu.kson.portfolio.domain.DomainValidationException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SpriteTest {

    @Test
    void acceptsALampInTheCorner() {
        assertThat(new Lamp(117, 60, 3, 4)).isEqualTo(Lamp.ofNullable(117, 60, 3, 4));
    }

    @ParameterizedTest
    @CsvSource({"-1,0,1,1,lampX", "120,0,1,1,lampX", "0,-1,1,1,lampY", "0,64,1,1,lampY",
            "118,0,3,1,lampW", "0,0,0,1,lampW", "0,61,1,4,lampH", "0,0,1,0,lampH"})
    void rejectsALampOutsideTheSprite(int x, int y, int w, int h, String field) {
        assertThatThrownBy(() -> new Lamp(x, y, w, h))
                .isInstanceOf(DomainValidationException.class).extracting("field").isEqualTo(field);
    }

    @Test
    void noLampValuesMeansNoLamp() {
        assertThat(Lamp.ofNullable(null, null, null, null)).isNull();
    }

    @Test
    void rejectsHalfALamp() {
        assertThatThrownBy(() -> Lamp.ofNullable(1, 2, null, 4))
                .isInstanceOf(DomainValidationException.class).extracting("field").isEqualTo("lampW");
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "https://example.com/a.png", "//example.com/a.png"})
    void rejectsAPictureThatIsNotAPathOnTheSite(String url) {
        assertThatThrownBy(() -> new Sprite(url, null, null))
                .isInstanceOf(DomainValidationException.class).extracting("field").isEqualTo("imageUrl");
    }

    @Test
    void rejectsAPictureAddressOver500Characters() {
        assertThatThrownBy(() -> new Sprite("/" + "x".repeat(500), null, null))
                .isInstanceOf(DomainValidationException.class).extracting("field").isEqualTo("imageUrl");
    }
}
