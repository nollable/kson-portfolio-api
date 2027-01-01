package nu.kson.portfolio.config;

import nu.kson.portfolio.domain.homelab.AllowedNetworks;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

/** @param allowedNetworks where the machines may be, such as 192.0.2.0/24. See {@link AllowedNetworks} */
@ConfigurationProperties("homelab.machines")
public record MachineProperties(List<String> allowedNetworks) {

    public MachineProperties {
        allowedNetworks = allowedNetworks == null ? AllowedNetworks.STANDARD : List.copyOf(allowedNetworks);
    }
}
