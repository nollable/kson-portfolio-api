package nu.kson.portfolio.domain.stats;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class LocationTest {

    @Test
    void keepsWhatCloudflareSends() {
        Location location = Location.of("se", " Stockholm County ", "Stockholm");
        assertThat(location).isEqualTo(new Location("SE", "Stockholm County", "Stockholm"));
        assertThat(location.isUnknown()).isFalse();
    }

    @Test
    void unknownAndTorAreNoCountry() {
        assertThat(Location.of("XX", null, null).isUnknown()).isTrue();
        assertThat(Location.of("T1", null, null).country()).isNull();
        assertThat(Location.of("SWE", null, null).country()).isNull();
    }

    @Test
    void decodesPercentEncodedNames() {
        assertThat(Location.of("SE", "V%C3%A4stra G%C3%B6taland", "G%C3%B6teborg").city()).isEqualTo("Göteborg");
        assertThat(Location.of("SE", null, "50%").city()).isEqualTo("50%");
    }

    @Test
    void dropsControlCharactersBlanksAndOverlongValues() {
        assertThat(Location.of(null, "  ", "Stock\nholm").city()).isEqualTo("Stockholm");
        assertThat(Location.of(null, "  ", null).region()).isNull();
        assertThat(Location.of(null, null, "x".repeat(100)).city()).hasSize(64);
    }
}
