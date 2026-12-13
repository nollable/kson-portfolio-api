package nu.kson.portfolio.application.stats;

import nu.kson.portfolio.application.stats.port.out.DailySaltStore;
import nu.kson.portfolio.domain.stats.ClientInfo;
import nu.kson.portfolio.domain.stats.ClientRequest;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HexFormat;
import java.util.Optional;

/**
 * Turns a request into sha256(salt of the day + IP). The same visitor gets the same hash all day
 * and a new, unrelated one tomorrow. The salt is cached and only read from the store when the day changes.
 */
public class VisitorIdentifier {

    private static final int SALT_BYTES = 32;

    private final DailySaltStore salts;
    private final Clock clock;
    private final ZoneId zone;
    private final SecureRandom random = new SecureRandom();
    private volatile DailySalt cached;

    private record DailySalt(LocalDate day, byte[] salt) {
    }

    public VisitorIdentifier(DailySaltStore salts, Clock clock, ZoneId zone) {
        this.salts = salts;
        this.clock = clock;
        this.zone = zone;
    }

    /** Empty for bots and for the site owner (logged in through Cloudflare Access). */
    public Optional<IdentifiedVisitor> identify(ClientRequest request) {
        ClientInfo client = ClientInfo.fromUserAgent(request.userAgent());
        if (client.bot() || request.admin()) {
            return Optional.empty();
        }
        Instant now = clock.instant();
        LocalDate day = LocalDate.ofInstant(now, zone);
        String ip = request.ip() == null ? "" : request.ip().trim();
        return Optional.of(new IdentifiedVisitor(hash(saltFor(day), ip), client, day, now, request.referrer(),
                request.campaign(), request.location(), request.session()));
    }

    private byte[] saltFor(LocalDate day) {
        DailySalt current = cached;
        if (current == null || !current.day().equals(day)) {
            byte[] candidate = new byte[SALT_BYTES];
            random.nextBytes(candidate);
            current = new DailySalt(day, salts.saltFor(day, candidate));
            cached = current;
        }
        return current.salt();
    }

    private static String hash(byte[] salt, String ip) {
        try {
            MessageDigest sha256 = MessageDigest.getInstance("SHA-256");
            sha256.update(salt);
            sha256.update(ip.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(sha256.digest());
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is missing from the JDK", e);
        }
    }
}
