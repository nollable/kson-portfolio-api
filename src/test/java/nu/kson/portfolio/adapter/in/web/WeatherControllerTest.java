package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.weather.WeatherReport;
import nu.kson.portfolio.domain.weather.WeatherType;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Instant;
import java.util.Optional;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class WeatherControllerTest {

    private static ResultActions getWeather(WeatherReport report) throws Exception {
        return MockMvcBuilders.standaloneSetup(new WeatherController(() -> Optional.ofNullable(report))).build()
                .perform(get("/api/weather")).andExpect(status().isOk());
    }

    @Test
    void returnsTheTemperatureAndTheType() throws Exception {
        getWeather(new WeatherReport(Instant.parse("2026-01-01T10:00:00Z"), 4.2, WeatherType.RAIN))
                .andExpect(jsonPath("$.available").value(true))
                .andExpect(jsonPath("$.temperature").value(4.2))
                .andExpect(jsonPath("$.type").value("RAIN"))
                .andExpect(header().string("Cache-Control", containsString("max-age=60")));
    }

    @Test
    void unknownWeatherIsStill200() throws Exception {
        getWeather(null).andExpect(jsonPath("$.available").value(false)).andExpect(jsonPath("$.type").isEmpty());
    }
}
