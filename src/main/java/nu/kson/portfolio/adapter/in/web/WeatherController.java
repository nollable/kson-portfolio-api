package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.weather.port.in.GetWeatherUseCase;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

@Tag(name = "Weather", description = "The weather in Stockholm, from SMHI, cached.")
@RestController
@RequestMapping("/api/weather")
public class WeatherController {

    private final GetWeatherUseCase weather;

    public WeatherController(GetWeatherUseCase weather) {
        this.weather = weather;
    }

    @Operation(summary = "The weather now. Always 200, available is false when it is unknown or turned off")
    @GetMapping
    public ResponseEntity<WeatherResponse> current() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(1)).cachePublic())
                .body(weather.current().map(WeatherResponse::of).orElse(WeatherResponse.UNAVAILABLE));
    }
}
