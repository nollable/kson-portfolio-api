package nu.kson.portfolio.domain.homelab;

import nu.kson.portfolio.domain.DomainValidationException;

import java.util.List;

/**
 * The networks a machine may be in. The backend calls an address that someone has typed in a form, so everything
 * outside them is refused, both when a machine is saved and before every call. Without networks nothing is allowed.
 */
public record AllowedNetworks(List<Ipv4Network> networks) {

    /** The home network and Tailscale. */
    public static final List<String> STANDARD = List.of("192.168.0.0/24", "100.64.0.0/10");

    public AllowedNetworks {
        networks = List.copyOf(networks);
    }

    public static AllowedNetworks parse(List<String> networks) {
        return new AllowedNetworks(networks.stream().map(Ipv4Network::parse).toList());
    }

    public void check(MachineAddress address) {
        if (networks.stream().noneMatch(network -> network.contains(address.host()))) {
            throw new DomainValidationException("address", "The address is not in an allowed network");
        }
    }
}
