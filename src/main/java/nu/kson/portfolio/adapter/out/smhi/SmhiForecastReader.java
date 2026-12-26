package nu.kson.portfolio.adapter.out.smhi;

import nu.kson.portfolio.application.weather.port.out.ForecastReader;
import nu.kson.portfolio.application.weather.port.out.ForecastUnavailableException;
import nu.kson.portfolio.domain.weather.Forecast;
import nu.kson.portfolio.domain.weather.WeatherReport;
import nu.kson.portfolio.domain.weather.WeatherType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.net.http.HttpClient;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

/** Reads the forecast for Stockholm from SMHI's open data, the snow1g model. */
@Component
public class SmhiForecastReader implements ForecastReader {

    static final String PATH = "/api/category/snow1g/version/1/geotype/point/lon/18.07/lat/59.33/data.json";

    /** SMHI's way of saying that a value is missing. */
    private static final int MISSING = 9999;

    private final RestClient restClient;

    public SmhiForecastReader(SmhiProperties properties) {
        // The read timeout of this factory covers the whole answer. SimpleClientHttpRequestFactory starts over at
        // every read, so an answer that drips in could keep the visitor waiting for much longer.
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .followRedirects(HttpClient.Redirect.NORMAL)
                .connectTimeout(properties.timeout())
                .build());
        factory.setReadTimeout(properties.timeout());
        this.restClient = RestClient.builder()
                .baseUrl(String.valueOf(properties.baseUrl()))
                .requestFactory(factory)
                .defaultHeader("Accept", "application/json")
                .defaultHeader("User-Agent", "kson-portfolio-api")
                .build();
    }

    @Override
    public Forecast read() {
        SmhiForecastResponse response;
        try {
            response = restClient.get().uri(PATH).retrieve().body(SmhiForecastResponse.class);
        } catch (RestClientException e) {
            throw new ForecastUnavailableException("Could not read the forecast from SMHI", e);
        }
        if (response == null || response.createdTime() == null || response.timeSeries() == null) {
            throw new ForecastUnavailableException("The answer from SMHI has no forecast", null);
        }
        List<WeatherReport> reports = response.timeSeries().stream()
                .filter(Objects::nonNull)
                .map(SmhiForecastReader::toReport)
                .flatMap(Optional::stream)
                .toList();
        return new Forecast(response.createdTime(), reports);
    }

    /** Empty when the step lacks a time, a temperature or a known symbol. */
    private static Optional<WeatherReport> toReport(SmhiForecastResponse.Step step) {
        SmhiForecastResponse.Data data = step.data();
        if (step.time() == null || data == null || data.symbol_code() == null
                || data.air_temperature() == null || data.air_temperature() >= MISSING) {
            return Optional.empty();
        }
        return type(data.symbol_code()).map(type -> new WeatherReport(step.time(), data.air_temperature(), type));
    }

    /**
     * The symbols are explained on
     * https://www.smhi.se/kunskapsbanken/meteorologi/vaderprognoser/vad-betyder-smhis-vadersymboler
     */
    static Optional<WeatherType> type(int symbol) {
        return Optional.ofNullable(switch (symbol) {
            case 1, 2 -> WeatherType.CLEAR;
            case 3, 4, 5, 6 -> WeatherType.CLOUDY;
            case 7 -> WeatherType.FOG;
            case 8, 9, 10, 18, 19, 20 -> WeatherType.RAIN;
            case 11, 21 -> WeatherType.THUNDER;
            case 12, 13, 14, 22, 23, 24 -> WeatherType.SLEET;
            case 15, 16, 17, 25, 26, 27 -> WeatherType.SNOW;
            default -> null;
        });
    }
}
