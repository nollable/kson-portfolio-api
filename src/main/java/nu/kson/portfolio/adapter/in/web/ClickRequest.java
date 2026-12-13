package nu.kson.portfolio.adapter.in.web;

/**
 * @param type   click (the default when missing), pageview or section
 * @param target  what was clicked, viewed or scrolled to, e.g. contact:linkedin, page:home or section:kontakt
 * @param session the browser tab's random session id; optional
 */
public record ClickRequest(String type, String target, String session) {

    public ClickRequest(String type, String target) {
        this(type, target, null);
    }

    public ClickRequest(String target) {
        this(null, target);
    }
}
