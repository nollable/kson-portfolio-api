package nu.kson.portfolio.adapter.out.turnstile;

import com.github.tomakehurst.wiremock.WireMockServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.time.Duration;

import static com.github.tomakehurst.wiremock.client.WireMock.*;
import static com.github.tomakehurst.wiremock.core.WireMockConfiguration.options;
import static org.assertj.core.api.Assertions.assertThat;

class TurnstileVerifierTest {

    private static final String PATH = "/turnstile/v0/siteverify";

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

    private TurnstileVerifier verifier(String secret) {
        return new TurnstileVerifier(new TurnstileProperties(secret,
                URI.create("http://localhost:" + wireMock.port()), Duration.ofMillis(500)));
    }

    @Test
    void isDisabledWithoutASecret() {
        assertThat(verifier("").enabled()).isFalse();
        assertThat(verifier(null).enabled()).isFalse();
    }

    @Test
    void isEnabledWithASecret() {
        assertThat(verifier("s3cret").enabled()).isTrue();
    }

    @Test
    void aSuccessfulAnswerAcceptsTheTokenAndSendsSecretTokenAndIp() {
        wireMock.stubFor(post(urlPathEqualTo(PATH)).willReturn(okJson("""
                {"success":true,"error-codes":[],"hostname":"kson.nu"}
                """)));
        assertThat(verifier("s3cret").verify("tok", "203.0.113.7")).isTrue();
        wireMock.verify(postRequestedFor(urlPathEqualTo(PATH))
                .withHeader("Content-Type", containing("application/x-www-form-urlencoded"))
                .withFormParam("secret", equalTo("s3cret"))
                .withFormParam("response", equalTo("tok"))
                .withFormParam("remoteip", equalTo("203.0.113.7")));
    }

    @Test
    void anUnsuccessfulAnswerRejectsTheToken() {
        wireMock.stubFor(post(urlPathEqualTo(PATH)).willReturn(okJson("""
                {"success":false,"error-codes":["invalid-input-response"]}
                """)));
        assertThat(verifier("s3cret").verify("tok", "203.0.113.7")).isFalse();
    }

    @Test
    void aServerErrorRejectsTheToken() {
        wireMock.stubFor(post(urlPathEqualTo(PATH)).willReturn(serverError()));
        assertThat(verifier("s3cret").verify("tok", "203.0.113.7")).isFalse();
    }

    @Test
    void aSlowAnswerRejectsTheToken() {
        wireMock.stubFor(post(urlPathEqualTo(PATH)).willReturn(okJson("{\"success\":true}").withFixedDelay(1500)));
        assertThat(verifier("s3cret").verify("tok", "203.0.113.7")).isFalse();
    }

    @Test
    void aMissingTokenIsRejectedWithoutAskingCloudflare() {
        assertThat(verifier("s3cret").verify(null, "203.0.113.7")).isFalse();
        assertThat(verifier("s3cret").verify(" ", "203.0.113.7")).isFalse();
        wireMock.verify(0, postRequestedFor(urlPathEqualTo(PATH)));
    }

    @Test
    void anOverlongTokenIsRejectedWithoutAskingCloudflare() {
        assertThat(verifier("s3cret").verify("t".repeat(2049), "203.0.113.7")).isFalse();
        wireMock.verify(0, postRequestedFor(urlPathEqualTo(PATH)));
    }
}
