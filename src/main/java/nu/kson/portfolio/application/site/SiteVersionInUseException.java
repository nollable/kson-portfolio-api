package nu.kson.portfolio.application.site;

/** The newest version is what visitors see, so it cannot be deleted. */
public class SiteVersionInUseException extends RuntimeException {

    public SiteVersionInUseException(long id) {
        super("Site version " + id + " is the one visitors see and cannot be deleted");
    }
}
