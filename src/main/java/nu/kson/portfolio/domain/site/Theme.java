package nu.kson.portfolio.domain.site;

public record Theme(ThemeMode mode, String name) {

    public Theme {
        mode = mode == null ? ThemeMode.AUTO : mode;
    }
}
