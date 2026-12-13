package nu.kson.portfolio.domain.stats;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class SessionIdTest {

    @Test
    void acceptsAUuidInAnyCase() {
        assertThat(SessionId.of(" 0F8E2C1A-7B3D-4E5F-9A6B-1C2D3E4F5A6B ")).isEqualTo("0f8e2c1a-7b3d-4e5f-9a6b-1c2d3e4f5a6b");
        assertThat(SessionId.of("0123456789abcdef")).isEqualTo("0123456789abcdef");
    }

    @Test
    void rejectsEverythingElse() {
        assertThat(SessionId.of(null)).isNull();
        assertThat(SessionId.of("")).isNull();
        assertThat(SessionId.of("abc")).isNull();
        assertThat(SessionId.of("a".repeat(37))).isNull();
        assertThat(SessionId.of("<script>alert(1)</script>")).isNull();
        assertThat(SessionId.of("-0123456789abcdef")).isNull();
    }
}
