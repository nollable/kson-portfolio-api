package nu.kson.portfolio.adapter.in.web;

/**
 * @param type   click (the default when missing), pageview or section
 * @param target what was clicked, viewed or scrolled to, e.g. contact:linkedin, page:home or section:kontakt
 */
public record ClickRequest(String type, String target) {

    public ClickRequest(String target) {
        this(null, target);
    }
}
