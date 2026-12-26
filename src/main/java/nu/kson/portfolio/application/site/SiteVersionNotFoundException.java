package nu.kson.portfolio.application.site;

public class SiteVersionNotFoundException extends RuntimeException {

    public SiteVersionNotFoundException(long id) {
        super("Site version not found: " + id);
    }
}
