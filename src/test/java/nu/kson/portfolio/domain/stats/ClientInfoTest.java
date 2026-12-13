package nu.kson.portfolio.domain.stats;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

class ClientInfoTest {

    @ParameterizedTest(name = "{1} / {2} / {3}")
    @CsvSource(delimiter = '|', value = {
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36|Windows|Chrome|desktop",
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0|Windows|Edge|desktop",
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0|Windows|Firefox|desktop",
            "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36|Android|Chrome|mobile",
            "Mozilla/5.0 (Linux; Android 15; SM-S928B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36|Android|Samsung|mobile",
            "Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36|Android|Chrome|tablet",
            "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1|iOS|Safari|mobile",
            "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0 Mobile/15E148 Safari/604.1|iOS|Chrome|mobile",
            "Mozilla/5.0 (iPad; CPU OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1|iOS|Safari|tablet",
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15|macOS|Safari|desktop",
            "Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0|Linux|Firefox|desktop",
            "Mozilla/5.0 (X11; CrOS x86_64 16093.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36|ChromeOS|Chrome|desktop",
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 OPR/120.0.0.0|Windows|Opera|desktop",
            "SomethingNew/1.0|Other|Other|desktop"})
    void readsOsBrowserAndDevice(String userAgent, String os, String browser, String device) {
        ClientInfo info = ClientInfo.fromUserAgent(userAgent);
        assertThat(info.os()).isEqualTo(os);
        assertThat(info.browser()).isEqualTo(browser);
        assertThat(info.device()).isEqualTo(device);
        assertThat(info.bot()).isFalse();
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/143.0.0.0 Safari/537.36",
            "curl/8.11.0",
            "python-requests/2.32.3",
            "Wget/1.25.0",
            "Java/25",
            "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
            "WhatsApp/2.24.1.6 A",
            "Mozilla/5.0 (compatible; UptimeRobot/2.0; http://www.uptimerobot.com/)",
            "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Safari/537.36 Playwright/1.50"})
    void recognisesBots(String userAgent) {
        assertThat(ClientInfo.fromUserAgent(userAgent).bot()).isTrue();
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = "   ")
    void aMissingUserAgentCountsAsABot(String userAgent) {
        assertThat(ClientInfo.fromUserAgent(userAgent).bot()).isTrue();
    }

    @Test
    void labelsFitTheDatabaseColumns() {
        ClientInfo info = ClientInfo.fromUserAgent("Mozilla/5.0 (X11; CrOS x86_64) Chrome/143.0 Safari/537.36");
        assertThat(info.os()).hasSizeLessThanOrEqualTo(16);
        assertThat(info.browser()).hasSizeLessThanOrEqualTo(16);
        assertThat(info.device()).hasSizeLessThanOrEqualTo(8);
    }
}
