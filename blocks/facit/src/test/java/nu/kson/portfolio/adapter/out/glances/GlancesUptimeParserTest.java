package nu.kson.portfolio.adapter.out.glances;

import org.junit.jupiter.api.Test;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

class GlancesUptimeParserTest {

    @Test
    void parsesDaysAndTime() {
        assertThat(GlancesUptimeParser.parse("7 days, 17:00:00"))
                .isEqualTo(Duration.ofDays(7).plusHours(17));
    }

    @Test
    void parsesOneDay() {
        assertThat(GlancesUptimeParser.parse("1 day, 2:03:04"))
                .isEqualTo(Duration.ofDays(1).plusHours(2).plusMinutes(3).plusSeconds(4));
    }

    @Test
    void parsesTimeWithoutDays() {
        assertThat(GlancesUptimeParser.parse("17:05:09"))
                .isEqualTo(Duration.ofHours(17).plusMinutes(5).plusSeconds(9));
    }

    @Test
    void stripsTheQuotesOfTheJsonString() {
        assertThat(GlancesUptimeParser.parse("\"16 days, 7:00:00\""))
                .isEqualTo(Duration.ofDays(16).plusHours(7));
    }

    @Test
    void ignoresSurroundingWhitespace() {
        assertThat(GlancesUptimeParser.parse("  0:12:00\n"))
                .isEqualTo(Duration.ofMinutes(12));
    }

    @Test
    void nullGivesNull() {
        assertThat(GlancesUptimeParser.parse(null)).isNull();
    }

    @Test
    void invalidTextGivesNull() {
        assertThat(GlancesUptimeParser.parse("a long time")).isNull();
    }

    @Test
    void emptyTextGivesNull() {
        assertThat(GlancesUptimeParser.parse("")).isNull();
    }
}
