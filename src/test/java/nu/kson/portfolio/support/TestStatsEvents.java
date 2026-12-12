package nu.kson.portfolio.support;

import nu.kson.portfolio.domain.stats.ClientInfo;
import nu.kson.portfolio.domain.stats.EventTarget;
import nu.kson.portfolio.domain.stats.EventType;
import nu.kson.portfolio.domain.stats.StatsEvent;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.HexFormat;

/** Events for the database tests. Every visitor() is new, so tests sharing one database never collide. */
public final class TestStatsEvents {

    public static final ClientInfo FIREFOX_LINUX = new ClientInfo("Linux", "Firefox", "desktop", false);
    public static final ClientInfo CHROME_ANDROID = new ClientInfo("Android", "Chrome", "mobile", false);

    private static final SecureRandom RANDOM = new SecureRandom();

    private TestStatsEvents() {
    }

    public static String visitor() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return HexFormat.of().formatHex(bytes);
    }

    public static StatsEvent visit(String visitor, LocalDate day, ClientInfo client) {
        return new StatsEvent(EventType.VISIT, EventTarget.SITE, visitor, client, day,
                day.atTime(12, 0).toInstant(ZoneOffset.UTC));
    }

    public static StatsEvent click(String target, String visitor, LocalDate day) {
        return new StatsEvent(EventType.CLICK, EventTarget.of(target), visitor, FIREFOX_LINUX, day,
                day.atTime(12, 0).toInstant(ZoneOffset.UTC));
    }
}
