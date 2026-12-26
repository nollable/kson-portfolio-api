package nu.kson.portfolio.domain.site;

/** A text in both languages. An empty language means that nothing of its own is written there. */
public record Translated(String sv, String en) {

    public Translated {
        sv = sv == null ? "" : sv.strip();
        en = en == null ? "" : en.strip();
    }
}
