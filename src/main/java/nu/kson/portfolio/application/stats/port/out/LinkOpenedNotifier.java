package nu.kson.portfolio.application.stats.port.out;

import nu.kson.portfolio.domain.stats.Location;
import nu.kson.portfolio.domain.stats.TrackedLink;

public interface LinkOpenedNotifier {

    /** Tells the owner that someone opened the link. Does nothing when not configured. Never throws. */
    void linkOpened(TrackedLink link, Location location);
}
