package nu.kson.portfolio.domain.site;

public record Weather(Boolean enabled) {

    public Weather {
        enabled = enabled == null || enabled;
    }
}
