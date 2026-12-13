package nu.kson.portfolio.adapter.out.homeassistant;

import com.github.tomakehurst.wiremock.WireMockServer;
import nu.kson.portfolio.domain.stats.Location;
import nu.kson.portfolio.domain.stats.TrackedLink;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static com.github.tomakehurst.wiremock.client.WireMock.*;
import static com.github.tomakehurst.wiremock.core.WireMockConfiguration.options;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

class HomeAssistantLinkNotifierTest {

    private static final TrackedLink SEB = new TrackedLink("seb-ai", "SEB", "Developer with AI Skills", null,
            Instant.parse("2026-12-13T12:00:00Z"));
    private static final Location STOCKHOLM = Location.of("SE", null, "Stockholm");

    private WireMockServer wireMock;

    @BeforeEach
    void startWireMock() {
        wireMock = new WireMockServer(options().dynamicPort());
        wireMock.start();
    }

    @AfterEach
    void stopWireMock() {
        wireMock.stop();
    }

    private HomeAssistantLinkNotifier notifier(String service) {
        return new HomeAssistantLinkNotifier(new HomeAssistantProperties(
                URI.create("http://localhost:" + wireMock.port()), "test-token", Duration.ofMillis(500), List.of(), service));
    }

    @Test
    void postsToTheNotifyService() {
        wireMock.stubFor(post(urlPathEqualTo("/api/services/notify/mobile_app_pixel")).willReturn(okJson("[]")));
        notifier("mobile_app_pixel").linkOpened(SEB, STOCKHOLM);
        wireMock.verify(postRequestedFor(urlPathEqualTo("/api/services/notify/mobile_app_pixel"))
                .withHeader("Authorization", equalTo("Bearer test-token"))
                .withRequestBody(matchingJsonPath("$.title", equalTo("SEB öppnade din länk")))
                .withRequestBody(matchingJsonPath("$.message",
                        equalTo("Developer with AI Skills · kson.nu/?r=seb-ai · Stockholm"))));
    }

    @Test
    void doesNothingWithoutAService() {
        HomeAssistantLinkNotifier off = notifier("");
        assertThat(off.enabled()).isFalse();
        off.linkOpened(SEB, STOCKHOLM);
        assertThat(wireMock.getAllServeEvents()).isEmpty();
    }

    @Test
    void anErrorFromHomeAssistantIsSwallowed() {
        wireMock.stubFor(post(anyUrl()).willReturn(serverError()));
        assertThatCode(() -> notifier("mobile_app_pixel").linkOpened(SEB, STOCKHOLM)).doesNotThrowAnyException();
    }

    @Test
    void aLinkWithoutNotesIsNamedByItsCode() {
        TrackedLink bare = new TrackedLink("volvo", null, null, null, Instant.EPOCH);
        assertThat(HomeAssistantLinkNotifier.title(bare)).isEqualTo("Länken volvo öppnades");
        assertThat(HomeAssistantLinkNotifier.message(bare, Location.UNKNOWN)).isEqualTo("kson.nu/?r=volvo");
    }
}
