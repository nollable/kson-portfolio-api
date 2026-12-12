package nu.kson.portfolio.domain.stats;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

class ReferrerTest {

    @Test
    void keepsOnlyTheHostWithoutWww() {
        assertThat(Referrer.sourceOf("https://www.linkedin.com/in/someone/?trk=abc", "kson.nu")).isEqualTo("linkedin.com");
        assertThat(Referrer.sourceOf("https://LNKD.in/xyz", "kson.nu")).isEqualTo("lnkd.in");
        assertThat(Referrer.sourceOf("http://google.se/", "kson.nu")).isEqualTo("google.se");
    }

    @Test
    void ourOwnSiteAndLocalhostCountAsDirect() {
        assertThat(Referrer.sourceOf("https://kson.nu/projects/kson-rental", "kson.nu")).isNull();
        assertThat(Referrer.sourceOf("https://www.kson.nu/", "kson.nu")).isNull();
        assertThat(Referrer.sourceOf("http://localhost:5173/", "localhost")).isNull();
        assertThat(Referrer.sourceOf("http://127.0.0.1:8080/", "kson.nu")).isNull();
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   ", "android-app://com.linkedin.android/", "not a url", "javascript:alert(1)", "https:///nohost"})
    void anythingElseIsNull(String url) {
        assertThat(Referrer.sourceOf(url, "kson.nu")).isNull();
    }

    @Test
    void aVeryLongHostIsCut() {
        String host = "a".repeat(80) + ".example";
        assertThat(Referrer.sourceOf("https://" + host + "/", "kson.nu")).hasSize(Referrer.MAX_LENGTH);
    }
}
