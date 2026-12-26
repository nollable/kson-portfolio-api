package nu.kson.portfolio.domain.site;

/** The clothes and movements of the pixel figure. */
public record Figure(String head, String eyes, String neck, String body, String extra, String idle, String click) {

    public static final String AUTO = "AUTO";
    public static final String NONE = "NONE";

    public Figure {
        head = head == null ? AUTO : head;
        eyes = eyes == null ? AUTO : eyes;
        neck = neck == null ? AUTO : neck;
        body = body == null ? AUTO : body;
        extra = extra == null ? NONE : extra;
        idle = idle == null ? "bob" : idle;
        click = click == null ? "pop" : click;
    }
}
