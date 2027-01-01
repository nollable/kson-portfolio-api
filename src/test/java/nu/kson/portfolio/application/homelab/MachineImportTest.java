package nu.kson.portfolio.application.homelab;

import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.homelab.AllowedNetworks;
import nu.kson.portfolio.domain.homelab.Machine;
import nu.kson.portfolio.support.InMemoryMachineStore;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import static nu.kson.portfolio.support.TestMachines.at;
import static nu.kson.portfolio.support.TestMachines.machine;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MachineImportTest {

    private static final Instant NOW = Instant.parse("2026-01-01T10:00:00Z");

    private final InMemoryMachineStore store = new InMemoryMachineStore();
    private final MachineImport machines = new MachineImport(store, AllowedNetworks.parse(List.of("192.0.2.0/24")),
            Clock.fixed(NOW, ZoneOffset.UTC));

    @Test
    void savesTheMachinesAndWhenItWasDone() {
        machines.runOnce(() -> List.of(machine("homelab-pi5"), machine("ha-pi4")));

        assertThat(store.machines).extracting(Machine::id).containsExactly("homelab-pi5", "ha-pi4");
        assertThat(store.importedAt).isEqualTo(NOW);
    }

    @Test
    void isDoneAlsoWithoutMachinesInTheConfiguration() {
        machines.runOnce(List::of);

        assertThat(store.imported()).isTrue();
    }

    @Test
    void theConfigurationIsNotReadWhenItIsDone() {
        machines.runOnce(List::of);

        machines.runOnce(() -> {
            throw new AssertionError("the configuration must not be read again");
        });
    }

    @Test
    void oneMachineOutsideTheAllowedNetworksStopsAllOfThem() {
        List<Machine> configured = List.of(machine("homelab-pi5"), at("outside", "127.0.0.1", 61208));

        assertThatThrownBy(() -> machines.runOnce(() -> configured)).isInstanceOf(DomainValidationException.class);

        assertThat(store.machines).isEmpty();
        assertThat(store.imported()).isFalse();
    }
}
