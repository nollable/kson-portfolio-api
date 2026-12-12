package nu.kson.portfolio.adapter.out.github;

import com.github.tomakehurst.wiremock.WireMockServer;
import nu.kson.portfolio.application.project.port.out.RepoInfoUnavailableException;
import nu.kson.portfolio.domain.project.GitHubRepoRef;
import nu.kson.portfolio.domain.project.RepoInfo;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.time.Duration;
import java.util.Optional;

import static com.github.tomakehurst.wiremock.client.WireMock.*;
import static com.github.tomakehurst.wiremock.core.WireMockConfiguration.options;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class GitHubRepoInfoReaderTest {

    private static final GitHubRepoRef REF = new GitHubRepoRef("nollable", "KSON-portfolio-api");
    private static final String REPO_PATH = "/repos/nollable/KSON-portfolio-api";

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

    private GitHubRepoInfoReader reader(String token) {
        return new GitHubRepoInfoReader(new GitHubRepoProperties(
                URI.create("http://localhost:" + wireMock.port()), token, Duration.ofMillis(500), null));
    }

    @Test
    void readsTheRepositoryAndItsLanguagesInOrder() {
        wireMock.stubFor(get(urlPathEqualTo(REPO_PATH)).willReturn(okJson("""
                {"name":"kson-portfolio-api","description":"Portfolio","homepage":"https://kson.nu","private":false}
                """)));
        wireMock.stubFor(get(urlPathEqualTo(REPO_PATH + "/languages")).willReturn(okJson("""
                {"Java":90000,"TypeScript":40000,"CSS":5000}
                """)));

        RepoInfo info = reader(null).read(REF).orElseThrow();

        assertThat(info.ref()).isEqualTo(new GitHubRepoRef("nollable", "kson-portfolio-api"));
        assertThat(info.description()).isEqualTo("Portfolio");
        assertThat(info.homepage()).hasToString("https://kson.nu");
        assertThat(info.languages()).containsExactly("Java", "TypeScript", "CSS");
    }

    @Test
    void blankHomepageAndNoLanguagesAreFine() {
        wireMock.stubFor(get(urlPathEqualTo(REPO_PATH)).willReturn(okJson("""
                {"name":"kson-portfolio-api","description":null,"homepage":""}
                """)));
        wireMock.stubFor(get(urlPathEqualTo(REPO_PATH + "/languages")).willReturn(okJson("{}")));

        RepoInfo info = reader(null).read(REF).orElseThrow();

        assertThat(info.homepage()).isNull();
        assertThat(info.languages()).isEmpty();
    }

    @Test
    void unknownRepositoryIsEmpty() {
        wireMock.stubFor(get(urlPathEqualTo(REPO_PATH)).willReturn(notFound()));

        assertThat(reader(null).read(REF)).isEqualTo(Optional.empty());
    }

    @Test
    void rateLimitIsUnavailable() {
        wireMock.stubFor(get(urlPathEqualTo(REPO_PATH)).willReturn(aResponse().withStatus(403)));

        assertThatThrownBy(() -> reader(null).read(REF)).isInstanceOf(RepoInfoUnavailableException.class);
    }

    @Test
    void timeoutIsUnavailable() {
        wireMock.stubFor(get(urlPathEqualTo(REPO_PATH)).willReturn(okJson("{}").withFixedDelay(1500)));

        assertThatThrownBy(() -> reader(null).read(REF)).isInstanceOf(RepoInfoUnavailableException.class);
    }

    @Test
    void sendsTheTokenWhenThereIsOne() {
        wireMock.stubFor(get(urlPathEqualTo(REPO_PATH)).willReturn(okJson("{\"name\":\"kson-portfolio-api\"}")));
        wireMock.stubFor(get(urlPathEqualTo(REPO_PATH + "/languages")).willReturn(okJson("{}")));

        reader("secret").read(REF);

        wireMock.verify(getRequestedFor(urlPathEqualTo(REPO_PATH))
                .withHeader("Authorization", equalTo("Bearer secret"))
                .withHeader("User-Agent", equalTo("kson-portfolio-api")));
    }
}
