package nu.kson.portfolio.config;

import nu.kson.portfolio.adapter.out.glances.GlancesProperties;
import nu.kson.portfolio.application.homelab.MachineImport;
import nu.kson.portfolio.domain.homelab.AllowedNetworks;
import nu.kson.portfolio.domain.homelab.Machine;
import nu.kson.portfolio.domain.homelab.MachineAddress;
import nu.kson.portfolio.domain.homelab.MachineKind;
import nu.kson.portfolio.support.InMemoryMachineStore;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.context.properties.bind.Binder;
import org.springframework.boot.context.properties.source.ConfigurationPropertySources;
import org.springframework.boot.env.YamlPropertySourceLoader;
import org.springframework.core.io.FileSystemResource;

import java.io.IOException;
import java.net.URI;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class MachineConfigTest {

    private static GlancesProperties.Node node(String id, String baseUrl) {
        return new GlancesProperties.Node(id, "Name " + id, "Role " + id, baseUrl == null ? null : URI.create(baseUrl),
                "/data", "cpu_thermal 0");
    }

    @Test
    void theConfiguredMachinesLookTheSameAsBefore() {
        List<Machine> machines = MachineConfig.configured(List.of(
                node("homelab-pi5", "http://192.0.2.10:61208"), node("ha-pi4", "http://192.0.2.11:61209")));

        assertThat(machines).containsExactly(
                new Machine("homelab-pi5", "Name homelab-pi5", "Role homelab-pi5", null, MachineKind.PI,
                        new MachineAddress("192.0.2.10", 61208), "/data", "cpu_thermal 0", false, true, true, 65, 0, 0),
                new Machine("ha-pi4", "Name ha-pi4", "Role ha-pi4", null, MachineKind.PI,
                        new MachineAddress("192.0.2.11", 61209), "/data", "cpu_thermal 0", false, true, true, 65, 1, 0));
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"http://localhost:61208", "http://192.0.2.10", "http://127.0.0.1:61208"})
    void aMachineThatCannotBeImportedDoesNotStopTheSite(String baseUrl) {
        InMemoryMachineStore store = new InMemoryMachineStore();
        MachineImport machines = new MachineImport(store, AllowedNetworks.parse(List.of("192.0.2.0/24")),
                Clock.fixed(Instant.parse("2026-01-01T10:00:00Z"), ZoneOffset.UTC));
        GlancesProperties properties = new GlancesProperties(null, List.of(node("homelab-pi5", baseUrl)));

        new MachineConfig().machineImportAtStart(machines, properties).afterSingletonsInstantiated();

        assertThat(store.imported()).isFalse();
    }

    /** The repository is public, so the addresses of the machines are only in the database. */
    @Test
    void theConfigurationFileHasNoMachines() throws IOException {
        var yaml = new YamlPropertySourceLoader().load("application", new FileSystemResource("src/main/resources/application.yaml"));

        GlancesProperties properties = new Binder(ConfigurationPropertySources.from(yaml))
                .bind("homelab.glances", GlancesProperties.class).get();

        assertThat(properties.nodes()).isEmpty();
    }

    @Test
    void aNewDatabaseStartsWithoutMachinesWhenNoneAreConfigured() {
        InMemoryMachineStore store = new InMemoryMachineStore();
        MachineImport machines = new MachineImport(store, AllowedNetworks.parse(List.of("192.0.2.0/24")),
                Clock.fixed(Instant.parse("2026-01-01T10:00:00Z"), ZoneOffset.UTC));

        new MachineConfig().machineImportAtStart(machines, new GlancesProperties(null, null)).afterSingletonsInstantiated();

        assertThat(store.imported()).isTrue();
        assertThat(store.all()).isEmpty();
    }

    @Test
    void theStandardNetworksApplyWhenNoneAreConfigured() {
        assertThat(new MachineProperties(null).allowedNetworks()).containsExactly("192.168.0.0/24", "100.64.0.0/10");
    }
}
