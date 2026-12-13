package nu.kson.portfolio.adapter.out.turnstile;

import nu.kson.portfolio.application.contact.port.out.HumanVerifier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Checks a token with Turnstile's siteverify. Fails closed: if Cloudflare does not answer, the
 * submission is rejected, and the visitor still has the direct mail link on the page.
 */
@Component
public class TurnstileVerifier implements HumanVerifier {

    private static final Logger log = LoggerFactory.getLogger(TurnstileVerifier.class);
    /** Turnstile's tokens are at most 2048 characters. */
    private static final int MAX_TOKEN_LENGTH = 2048;

    private final String secret;
    private final RestClient restClient;

    public TurnstileVerifier(TurnstileProperties properties) {
        this.secret = properties.secret();
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(properties.timeout());
        factory.setReadTimeout(properties.timeout());
        this.restClient = RestClient.builder()
                .baseUrl(String.valueOf(properties.baseUrl()))
                .requestFactory(factory)
                .build();
    }

    @Override
    public boolean enabled() {
        return !secret.isEmpty();
    }

    @Override
    public boolean verify(String token, String clientIp) {
        if (token == null || token.isBlank() || token.length() > MAX_TOKEN_LENGTH) {
            return false;
        }
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("secret", secret);
        form.add("response", token);
        if (clientIp != null && !clientIp.isBlank()) {
            form.add("remoteip", clientIp);
        }
        try {
            TurnstileResponse response = restClient.post()
                    .uri("/turnstile/v0/siteverify")
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(form)
                    .retrieve()
                    .body(TurnstileResponse.class);
            return response != null && response.success();
        } catch (RestClientException e) {
            log.warn("Turnstile could not be reached: {}", e.getMessage());
            return false;
        }
    }
}
