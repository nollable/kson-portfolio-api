package nu.kson.portfolio.adapter.out.glances;

import nu.kson.portfolio.domain.homelab.AllowedNetworks;
import nu.kson.portfolio.domain.homelab.MachineAddress;
import org.springframework.http.client.ClientHttpResponse;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.io.InputStream;
import java.net.ProtocolException;
import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

/**
 * One GET to a machine. The address comes from a form in admin, so every call checks that it is in an allowed network,
 * never follows a redirect and never reads more than {@link #MAX_BYTES}.
 */
final class GlancesClient {

    /** Many times what Glances answers on a machine with a lot of containers. */
    static final int MAX_BYTES = 1_000_000;

    private static final JsonMapper JSON = JsonMapper.builder()
            .disable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
            .build();

    private final AllowedNetworks networks;
    private final RestClient client;

    /** @param timeout for connecting, and for the whole answer */
    GlancesClient(AllowedNetworks networks, Duration timeout) {
        this.networks = networks;
        // HTTP/1.1, because the offer to switch to HTTP/2 makes Glances log a warning for every call.
        HttpClient http = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .followRedirects(HttpClient.Redirect.NEVER)
                .proxy(HttpClient.Builder.NO_PROXY)
                .connectTimeout(timeout)
                .build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(http);
        factory.setReadTimeout(timeout);
        this.client = RestClient.builder().requestFactory(factory).build();
    }

    /**
     * @throws nu.kson.portfolio.domain.DomainValidationException when the address is not allowed. Nothing is sent then
     * @throws GlancesUnreachableException when there is no answer
     * @throws GlancesException when the answer is not one from Glances
     */
    <T> T read(MachineAddress address, String path, Class<T> type) {
        byte[] body = body(address, path);
        try {
            T value = JSON.readValue(body, type);
            if (value == null) {
                throw new GlancesException(path + " is null", null);
            }
            return value;
        } catch (JacksonException e) {
            throw new GlancesException(path + " is not what Glances answers", e);
        }
    }

    /** Null instead of a {@link GlancesException}, for what not every machine has. */
    <T> T readOptional(MachineAddress address, String path, Class<T> type) {
        try {
            return read(address, path, type);
        } catch (GlancesException e) {
            return null;
        }
    }

    String readText(MachineAddress address, String path) {
        return new String(body(address, path), StandardCharsets.UTF_8);
    }

    private byte[] body(MachineAddress address, String path) {
        networks.check(address);
        try {
            return client.get()
                    .uri("http://" + address.host() + ":" + address.port() + path)
                    .exchange((request, response) -> limited(path, response));
        } catch (RestClientException e) {
            if (e.getCause() instanceof ProtocolException) {
                throw new GlancesException(path + " is not answered with HTTP", e);
            }
            throw new GlancesUnreachableException(path + " could not be read", e);
        }
    }

    private static byte[] limited(String path, ClientHttpResponse response) throws IOException {
        if (!response.getStatusCode().is2xxSuccessful()) {
            throw new GlancesException(path + " answered " + response.getStatusCode().value(), null);
        }
        InputStream body = response.getBody();
        byte[] bytes = body.readNBytes(MAX_BYTES + 1);
        if (bytes.length > MAX_BYTES) {
            body.close(); // otherwise Spring reads the rest before it closes the connection
            throw new GlancesException(path + " is too large", null);
        }
        return bytes;
    }
}
