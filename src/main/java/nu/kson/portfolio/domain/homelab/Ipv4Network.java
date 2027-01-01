package nu.kson.portfolio.domain.homelab;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** A range of IPv4 addresses, written as {@code 192.0.2.0/24}. */
public record Ipv4Network(int base, int prefix) {

    /**
     * Four decimal numbers and nothing else. 0177.0.0.1, 0x7f.0.0.1, 127.1 and 2130706433 are other ways to write
     * an address, which programs read differently, so none of them is accepted.
     */
    private static final Pattern ADDRESS = Pattern.compile("(0|[1-9][0-9]{0,2})\\.(0|[1-9][0-9]{0,2})\\.(0|[1-9][0-9]{0,2})\\.(0|[1-9][0-9]{0,2})");
    private static final Pattern PREFIX = Pattern.compile("[0-9]{1,2}");

    public Ipv4Network {
        if (prefix < 0 || prefix > 32) {
            throw new IllegalArgumentException("The prefix must be between 0 and 32");
        }
        base &= mask(prefix);
    }

    public static Ipv4Network parse(String text) {
        String[] parts = text.strip().split("/", -1);
        if (parts.length != 2 || !isAddress(parts[0]) || !PREFIX.matcher(parts[1]).matches()) {
            throw new IllegalArgumentException("Not an IPv4 network: " + text);
        }
        return new Ipv4Network(bits(parts[0]), Integer.parseInt(parts[1]));
    }

    /** False for anything that is not an address. */
    public boolean contains(String address) {
        return isAddress(address) && (bits(address) & mask(prefix)) == base;
    }

    static boolean isAddress(String text) {
        if (text == null) {
            return false;
        }
        Matcher matcher = ADDRESS.matcher(text);
        if (!matcher.matches()) {
            return false;
        }
        for (int i = 1; i <= 4; i++) {
            if (Integer.parseInt(matcher.group(i)) > 255) {
                return false;
            }
        }
        return true;
    }

    private static int bits(String address) {
        int result = 0;
        for (String part : address.split("\\.")) {
            result = result << 8 | Integer.parseInt(part);
        }
        return result;
    }

    /** A shift by 32 does nothing in Java, so /0 needs its own case. */
    private static int mask(int prefix) {
        return prefix == 0 ? 0 : -1 << (32 - prefix);
    }
}
