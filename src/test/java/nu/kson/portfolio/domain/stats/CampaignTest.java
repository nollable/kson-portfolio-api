package nu.kson.portfolio.domain.stats;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class CampaignTest {

    @Test
    void acceptsShortCodesInAnyCase() {
        assertThat(Campaign.of(" Volvo ")).isEqualTo("volvo");
        assertThat(Campaign.of("tandem-health-2")).isEqualTo("tandem-health-2");
    }

    @Test
    void rejectsEverythingElse() {
        assertThat(Campaign.of(null)).isNull();
        assertThat(Campaign.of("")).isNull();
        assertThat(Campaign.of("a b")).isNull();
        assertThat(Campaign.of("-volvo")).isNull();
        assertThat(Campaign.of("a".repeat(33))).isNull();
        assertThat(Campaign.of("<script>")).isNull();
    }
}
