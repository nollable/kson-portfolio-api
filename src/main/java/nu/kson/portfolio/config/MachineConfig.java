package nu.kson.portfolio.config;

import nu.kson.portfolio.adapter.out.glances.GlancesProperties;
import nu.kson.portfolio.application.homelab.MachineAdminService;
import nu.kson.portfolio.application.homelab.MachineImport;
import nu.kson.portfolio.application.homelab.port.out.MachineStore;
import nu.kson.portfolio.application.homelab.port.out.MachineTester;
import nu.kson.portfolio.application.homelab.port.out.MachineWriter;
import nu.kson.portfolio.domain.homelab.AllowedNetworks;
import nu.kson.portfolio.domain.homelab.Machine;
import nu.kson.portfolio.domain.homelab.MachineAddress;
import nu.kson.portfolio.domain.homelab.MachineKind;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.net.URI;
import java.time.Clock;
import java.util.List;
import java.util.stream.IntStream;

/** The homelab machines: where they may be, and the one time they are moved from application.yaml to the database. */
@Configuration
public class MachineConfig {

    private static final Logger log = LoggerFactory.getLogger(MachineConfig.class);

    @Bean
    public AllowedNetworks allowedNetworks(MachineProperties properties) {
        return AllowedNetworks.parse(properties.allowedNetworks());
    }

    @Bean
    public MachineAdminService machineAdminService(MachineStore store, MachineWriter writer, MachineTester tester,
                                                   AllowedNetworks networks) {
        return new MachineAdminService(store, writer, tester, networks);
    }

    @Bean
    public MachineImport machineImport(MachineStore store, AllowedNetworks networks, Clock clock) {
        return new MachineImport(store, networks, clock);
    }

    /** Runs before the web server starts, so no visitor sees the page without machines. A failure never stops the site. */
    @Bean
    public SmartInitializingSingleton machineImportAtStart(MachineImport machines, GlancesProperties properties) {
        return () -> {
            try {
                machines.runOnce(() -> configured(properties.nodes()));
            } catch (RuntimeException e) {
                log.error("The machines in homelab.glances.nodes were not imported. The next start tries again", e);
            }
        };
    }

    /** The configuration only has Raspberry Pis that are always on. */
    static List<Machine> configured(List<GlancesProperties.Node> nodes) {
        return IntStream.range(0, nodes.size()).mapToObj(position -> {
            GlancesProperties.Node node = nodes.get(position);
            URI url = node.baseUrl();
            MachineAddress address = url == null ? null : new MachineAddress(url.getHost(), url.getPort());
            return new Machine(node.id(), node.displayName(), node.role(), null, MachineKind.PI, address,
                    node.diskMountPoint(), node.tempSensorLabel(), false, true, true, Machine.DEFAULT_TEMP_WARN, position, 0);
        }).toList();
    }
}
