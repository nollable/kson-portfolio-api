package nu.kson.portfolio.adapter.out.homeassistant;

import nu.kson.portfolio.application.stats.port.out.LinkOpenedNotifier;
import nu.kson.portfolio.domain.stats.Location;
import nu.kson.portfolio.domain.stats.TrackedLink;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.Map;
import java.util.regex.Pattern;

/**
 * Sends a push to the owner's phone through a Home Assistant notify service
 * ({@code POST /api/services/notify/<service>}), with the token the sensors already use.
 */
@Component
public class HomeAssistantLinkNotifier implements LinkOpenedNotifier {

    private static final Logger log = LoggerFactory.getLogger(HomeAssistantLinkNotifier.class);
    private static final Pattern SERVICE = Pattern.compile("^[a-z0-9_]+$");

    private final String service;
    private final RestClient restClient;

    public HomeAssistantLinkNotifier(HomeAssistantProperties properties) {
        boolean configured = properties.baseUrl() != null && !properties.baseUrl().toString().isBlank()
                && properties.token() != null && !properties.token().isBlank()
                && SERVICE.matcher(properties.notifyService()).matches();
        if (!configured && !properties.notifyService().isEmpty()) {
            log.warn("Tracked link notices are off: Home Assistant base-url, token or a valid notify-service is missing");
        }
        this.service = configured ? properties.notifyService() : null;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(properties.timeout());
        factory.setReadTimeout(properties.timeout());
        RestClient.Builder builder = RestClient.builder().requestFactory(factory);
        if (configured) {
            builder.baseUrl(String.valueOf(properties.baseUrl()))
                    .defaultHeader("Authorization", "Bearer " + properties.token());
        }
        this.restClient = builder.build();
    }

    public boolean enabled() {
        return service != null;
    }

    @Override
    public void linkOpened(TrackedLink link, Location location) {
        if (service == null) {
            return;
        }
        try {
            restClient.post()
                    .uri("/api/services/notify/{service}", service)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("title", title(link), "message", message(link, location)))
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException e) {
            log.warn("Could not send the notice for tracked link {}: {}", link.code(), e.getMessage());
        }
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
