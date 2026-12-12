package nu.kson.portfolio.application.stats;

import nu.kson.portfolio.domain.stats.ClientInfo;
import nu.kson.portfolio.domain.stats.EventTarget;
import nu.kson.portfolio.domain.stats.EventType;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

class IdentifiedVisitorTest {

    private static final IdentifiedVisitor VISITOR = new IdentifiedVisitor("a".repeat(64),
            ClientInfo.fromUserAgent("Mozilla/5.0 (X11; Linux x86_64; rv:120.0) Gecko/20100101 Firefox/120.0"),
            LocalDate.of(2026, 12, 12), Instant.parse("2026-12-12T10:00:00Z"), "linkedin.com");

    @Test
    void aVisitKeepsTheReferrer() {
        assertThat(VISITOR.event(EventType.VISIT, EventTarget.SITE).referrer()).isEqualTo("linkedin.com");
    }

    @Test
    void aClickDoesNot() {
        assertThat(VISITOR.event(EventType.CLICK, EventTarget.of("contact:github")).referrer()).isNull();
    }
}
