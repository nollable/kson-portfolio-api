package nu.kson.portfolio.domain.motorcycle;

import nu.kson.portfolio.domain.DomainValidationException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class WheelsTest {

    @Test
    void acceptsWheelsThatTouchTheEdges() {
        assertThat(Wheels.ofNullable(9, 9, 111, 55, 9)).isEqualTo(new Wheels(9, 9, 111, 55, 9));
    }

    @ParameterizedTest
    @CsvSource({"-1,50,90,50,9,rearX", "120,50,90,50,9,rearX", "22,-1,90,50,9,rearY", "22,64,90,50,9,rearY",
            "22,50,-1,50,9,frontX", "22,50,120,50,9,frontX", "22,50,90,-1,9,frontY", "22,50,90,64,9,frontY"})
    void rejectsAHubOutsideTheSprite(int rearX, int rearY, int frontX, int frontY, int radius, String field) {
        assertThatThrownBy(() -> new Wheels(rearX, rearY, frontX, frontY, radius))
                .isInstanceOf(DomainValidationException.class).extracting("field").isEqualTo(field);
    }

    /** No size, and over each of the four edges. */
    @ParameterizedTest
    @CsvSource({"22,50,90,50,0", "22,50,90,50,-1", "8,50,90,50,9", "22,50,112,50,9", "22,8,90,50,9", "22,50,90,56,9"})
    void rejectsARadiusThatDoesNotFit(int rearX, int rearY, int frontX, int frontY, int radius) {
        assertThatThrownBy(() -> new Wheels(rearX, rearY, frontX, frontY, radius))
                .isInstanceOf(DomainValidationException.class).extracting("field").isEqualTo("radius");
    }

    @Test
    void noValuesMeansNoWheels() {
        assertThat(Wheels.ofNullable(null, null, null, null, null)).isNull();
    }

    @ParameterizedTest
    @CsvSource({",50,90,50,9,rearX", "22,,90,50,9,rearY", "22,50,,50,9,frontX", "22,50,90,,9,frontY", "22,50,90,50,,radius"})
    void rejectsWheelsWithAValueMissing(Integer rearX, Integer rearY, Integer frontX, Integer frontY, Integer radius,
                                        String field) {
        assertThatThrownBy(() -> Wheels.ofNullable(rearX, rearY, frontX, frontY, radius))
                .isInstanceOf(DomainValidationException.class).extracting("field").isEqualTo(field);
    }
}
