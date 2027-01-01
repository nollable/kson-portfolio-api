package nu.kson.portfolio.domain.homelab;

import nu.kson.portfolio.domain.DomainValidationException;

/** Where Glances answers on a machine: an IPv4 address and a port, never a URL or a name. */
public record MachineAddress(String host, int port) {

    public static final int DEFAULT_PORT = 61208;
    public static final int MIN_PORT = 1024;
    public static final int MAX_PORT = 65535;

    public MachineAddress {
        if (!Ipv4Network.isAddress(host)) {
            throw new DomainValidationException("address", "Must be an IPv4 address, such as 192.0.2.10");
        }
        if (port < MIN_PORT || port > MAX_PORT) {
            throw new DomainValidationException("port", "Must be between " + MIN_PORT + " and " + MAX_PORT);
        }
    }
}
