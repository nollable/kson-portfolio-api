package nu.kson.portfolio.adapter.out.homeassistant;

import nu.kson.portfolio.application.stats.port.out.LinkOpenedNotifier;
import nu.kson.portfolio.domain.stats.Location;
import nu.kson.portfolio.domain.stats.TrackedLink;
import org.springframework.stereotype.Component;

/** Tells the owner's phone that a tracked link was opened. */
@Component
public class HomeAssistantLinkNotifier implements LinkOpenedNotifier {

    private final HomeAssistantPush push;

    public HomeAssistantLinkNotifier(HomeAssistantProperties properties) {
        this.push = new HomeAssistantPush(properties, "Tracked link");
    }

    public boolean enabled() {
        return push.enabled();
    }

    @Override
    public void linkOpened(TrackedLink link, Location location) {
        push.send(title(link), message(link, location));
    }

    static String title(TrackedLink link) {
        return link.company() != null ? link.company() + " öppnade din länk" : "Länken " + link.code() + " öppnades";
    }

    static String message(TrackedLink link, Location location) {
        StringBuilder sb = new StringBuilder();
        if (link.role() != null) {
            sb.append(link.role()).append(" · ");
        }
        sb.append("kson.nu/?r=").append(link.code());
        String place = location.city() != null ? location.city() : location.country();
        if (place != null) {
            sb.append(" · ").append(place);
        }
        return sb.toString();
    }
}
