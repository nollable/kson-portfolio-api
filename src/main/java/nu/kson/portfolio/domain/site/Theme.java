package nu.kson.portfolio.domain.site;

/**
 * How the look of the page is chosen.
 *
 * @param name the theme for {@link ThemeMode#FIXED}. Dropped in the other modes, because then nothing shows it
 */
public record Theme(ThemeMode mode, String name) {

    public Theme {
        mode = mode == null ? ThemeMode.AUTO : mode;
        name = mode == ThemeMode.FIXED ? name : null;
    }
}
