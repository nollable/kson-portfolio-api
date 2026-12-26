package nu.kson.portfolio.adapter.out.smhi;

import com.github.tomakehurst.wiremock.WireMockServer;
import nu.kson.portfolio.application.weather.port.out.ForecastUnavailableException;
import nu.kson.portfolio.domain.weather.Forecast;
import nu.kson.portfolio.domain.weather.WeatherReport;
import nu.kson.portfolio.domain.weather.WeatherType;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;

import static com.github.tomakehurst.wiremock.client.WireMock.*;
import static com.github.tomakehurst.wiremock.core.WireMockConfiguration.options;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.junit.jupiter.api.Assertions.assertTimeout;

class SmhiForecastReaderTest {

    private WireMockServer wireMock;

    @BeforeEach
    void startWireMock() {
        wireMock = new WireMockServer(options().dynamicPort());
        wireMock.start();
    }

    @AfterEach
    void stopWireMock() {
        wireMock.stop();
    }

    private Forecast read(String body) {
        wireMock.stubFor(get(urlEqualTo(SmhiForecastReader.PATH)).willReturn(okJson(body)));
        return reader().read();
    }

    private SmhiForecastReader reader() {
        return new SmhiForecastReader(new SmhiProperties(URI.create("http://localhost:" + wireMock.port()),
                Duration.ofMillis(500)));
    }

    /** The whole answer for Stockholm, saved from SMHI on 2026-12-26. */
    @Test
    void readsARealAnswer() throws IOException {
        String body;
        try (InputStream file = getClass().getResourceAsStream("/smhi/stockholm-2026-12-26.json")) {
            body = new String(file.readAllBytes(), StandardCharsets.UTF_8);
        }

        Forecast forecast = read(body);

        assertThat(forecast.createdAt()).isEqualTo(Instant.parse("2026-12-26T09:47:03Z"));
        assertThat(forecast.reports()).hasSize(95);
        assertThat(forecast.reports().getFirst())
                .isEqualTo(new WeatherReport(Instant.parse("2026-12-26T10:00:00Z"), 6.7, WeatherType.CLOUDY));
    }

    @ParameterizedTest
    @CsvSource({"1,CLEAR", "2,CLEAR", "3,CLOUDY", "4,CLOUDY", "5,CLOUDY", "6,CLOUDY", "7,FOG", "8,RAIN", "9,RAIN",
            "10,RAIN", "11,THUNDER", "12,SLEET", "13,SLEET", "14,SLEET", "15,SNOW", "16,SNOW", "17,SNOW", "18,RAIN",
            "19,RAIN", "20,RAIN", "21,THUNDER", "22,SLEET", "23,SLEET", "24,SLEET", "25,SNOW", "26,SNOW", "27,SNOW"})
    void knowsEverySymbol(int symbol, WeatherType type) {
        assertThat(SmhiForecastReader.type(symbol)).contains(type);
    }

    @ParameterizedTest
    @ValueSource(ints = {0, 28, 9999})
    void anUnknownSymbolHasNoType(int symbol) {
        assertThat(SmhiForecastReader.type(symbol)).isEmpty();
    }

    @Test
    void skipsStepsWithMissingValues() {
        Forecast forecast = read("""
                {"createdTime": "2026-01-01T10:00:00Z", "timeSeries": [
                  {"time": "2026-01-01T10:00:00Z", "data": {"air_temperature": 9999, "symbol_code": 1}},
                  {"time": "2026-01-01T11:00:00Z", "data": {"air_temperature": 3.0, "symbol_code": 9999}},
                  {"time": "2026-01-01T12:00:00Z", "data": {"air_temperature": 3.0}},
                  {"time": "2026-01-01T13:00:00Z"},
                  {"time": "2026-01-01T14:00:00Z", "data": {"air_temperature": -2.5, "symbol_code": 26}}]}
                """);
        assertThat(forecast.reports())
                .containsExactly(new WeatherReport(Instant.parse("2026-01-01T14:00:00Z"), -2.5, WeatherType.SNOW));
    }

    @ParameterizedTest
    @ValueSource(strings = {"{}", "[]", "not json"})
    void anAnswerWithoutAForecastIsUnavailable(String body) {
        assertThatThrownBy(() -> read(body)).isInstanceOf(ForecastUnavailableException.class);
    }

    @Test
    void aServerErrorIsUnavailable() {
        wireMock.stubFor(get(urlEqualTo(SmhiForecastReader.PATH)).willReturn(serverError()));
        assertThatThrownBy(() -> reader().read()).isInstanceOf(ForecastUnavailableException.class);
    }

    @Test
    void aSlowAnswerIsUnavailable() {
        wireMock.stubFor(get(urlEqualTo(SmhiForecastReader.PATH)).willReturn(okJson("{}").withFixedDelay(1500)));
        assertThatThrownBy(() -> reader().read()).isInstanceOf(ForecastUnavailableException.class);
    }

    /** Every part comes well within the limit of 500 ms, but the whole answer takes 3 seconds. */
    @Test
    void anAnswerThatDripsInIsUnavailableWhenTheTimeIsUp() {
        String body = "{\"createdTime\": \"2026-01-01T10:00:00Z\", \"timeSeries\": []}";
        wireMock.stubFor(get(urlEqualTo(SmhiForecastReader.PATH))
                .willReturn(okJson(body).withChunkedDribbleDelay(15, 3000)));
        assertTimeout(Duration.ofMillis(1500), () ->
                assertThatThrownBy(() -> reader().read()).isInstanceOf(ForecastUnavailableException.class));
    }

    @Test
    void waitsThreeSecondsByDefault() {
        assertThat(new SmhiProperties(null, null).timeout()).isEqualTo(Duration.ofSeconds(3));
    }
}
