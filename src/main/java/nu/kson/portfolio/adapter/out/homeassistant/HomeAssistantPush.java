package nu.kson.portfolio.adapter.out.homeassistant;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.Map;
import java.util.regex.Pattern;

/**
 * Sends a push to the owner's phone through a Home Assistant notify service
 * ({@code POST /api/services/notify/<service>}), with the token the sensors already use.
 */
final class HomeAssistantPush {

    private static final Logger log = LoggerFactory.getLogger(HomeAssistantPush.class);
    private static final Pattern SERVICE = Pattern.compile("^[a-z0-9_]+$");

    private final String service;
    private final RestClient restClient;

    /** @param what what the notices are about, for the log */
    HomeAssistantPush(HomeAssistantProperties properties, String what) {
        boolean configured = properties.baseUrl() != null && !properties.baseUrl().toString().isBlank()
                && properties.token() != null && !properties.token().isBlank()
                && SERVICE.matcher(properties.notifyService()).matches();
        if (!configured && !properties.notifyService().isEmpty()) {
            log.warn("{} notices are off: Home Assistant base-url, token or a valid notify-service is missing", what);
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

    boolean enabled() {
        return service != null;
    }

    /** False when it is off or Home Assistant did not take it. */
    boolean send(String title, String message) {
        if (service == null) {
            return false;
        }
        try {
            restClient.post()
                    .uri("/api/services/notify/{service}", service)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("title", title, "message", message))
                    .retrieve()
                    .toBodilessEntity();
            return true;
        } catch (RestClientException e) {
            log.warn("Could not send the notice \"{}\": {}", title, e.getMessage());
            return false;
        }
    }
}
