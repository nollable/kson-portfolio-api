package nu.kson.portfolio.application.homelab;

import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.homelab.AllowedNetworks;
import nu.kson.portfolio.domain.homelab.Machine;
import nu.kson.portfolio.domain.homelab.MachineAddress;
import nu.kson.portfolio.domain.homelab.MachineKind;
import nu.kson.portfolio.domain.homelab.MachineSettings;
import nu.kson.portfolio.domain.homelab.MachineTestResult;
import nu.kson.portfolio.support.InMemoryMachineStore;
import nu.kson.portfolio.support.TestMachines;
import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MachineAdminServiceTest {

    private static final String ALLOWED = "192.0.2.50";
    private static final String NOT_ALLOWED = "127.0.0.1";

    private final InMemoryMachineStore store = new InMemoryMachineStore();
    private final List<MachineAddress> called = new ArrayList<>();
    private final MachineAdminService service = new MachineAdminService(store, store, address -> {
        called.add(address);
        return MachineTestResult.Failed.NOT_GLANCES;
    }, AllowedNetworks.parse(List.of("192.0.2.0/24")));

    private static MachineSettings settings(String name, String host) {
        return new MachineSettings(name, "Roll", "Role", MachineKind.SERVER, new MachineAddress(host, 61208), "/", "cpu", true,
                false, true, 70);
    }

    private static void assertRejected(String field, ThrowingCallable call) {
        assertThatThrownBy(call).isInstanceOfSatisfying(DomainValidationException.class,
                e -> assertThat(e.getField()).isEqualTo(field));
    }

    private void givenThree() {
        store.machines.addAll(List.of(TestMachines.machine("a"), TestMachines.hidden("b"), TestMachines.sleeper("c")));
    }

    @Test
    void aNewMachineIsPlacedLastWithAnIdFromItsName() {
        store.machines.add(TestMachines.create("first", "First", "", MachineKind.PI, ALLOWED, 61208, false, true, 4));

        Machine created = service.createMachine(settings("Ny Maskin", ALLOWED));

        assertThat(created).isEqualTo(settings("Ny Maskin", ALLOWED).toMachine("ny-maskin", 5, 0));
        assertThat(store.machines).contains(created);
    }

    @Test
    void twoMachinesWithTheSameNameGetDifferentIds() {
        service.createMachine(settings("Pi", ALLOWED));
        assertThat(service.createMachine(settings("Pi", ALLOWED)).id()).isEqualTo("pi-2");
    }

    @Test
    void theTwelfthMachineIsAllowedAndTheThirteenthIsNot() {
        for (int i = 0; i < 12; i++) {
            service.createMachine(settings("Pi", ALLOWED));
        }
        assertRejected("machines", () -> service.createMachine(settings("Pi", ALLOWED)));
        assertThat(store.machines).hasSize(12);
    }

    @Test
    void aMachineAtAnAddressThatIsNotAllowedIsNotCreated() {
        assertRejected("address", () -> service.createMachine(settings("Pi", NOT_ALLOWED)));
        assertThat(store.machines).isEmpty();
    }

    @Test
    void aMachineCannotBeMovedToAnAddressThatIsNotAllowed() {
        givenThree();
        assertRejected("address", () -> service.updateMachine("a", settings("A", NOT_ALLOWED), 0));
        assertThat(store.machines.getFirst()).isEqualTo(TestMachines.machine("a"));
    }

    @Test
    void aNewNameDoesNotChangeTheIdOrThePosition() {
        store.machines.add(TestMachines.create("pi", "Pi", "", MachineKind.PI, ALLOWED, 61208, false, true, 3));

        Machine updated = service.updateMachine("pi", settings("Nytt namn", ALLOWED), 0);

        assertThat(updated).isEqualTo(settings("Nytt namn", ALLOWED).toMachine("pi", 3, 1));
    }

    @Test
    void anOldVersionChangesNothing() {
        givenThree();
        Machine current = service.updateMachine("a", settings("Först", ALLOWED), 0);

        assertThatThrownBy(() -> service.updateMachine("a", settings("Sedan", ALLOWED), 0))
                .isInstanceOfSatisfying(MachineVersionConflictException.class,
                        e -> assertThat(e.getCurrentVersion()).isEqualTo(1));
        assertThat(service.getMachine("a")).isEqualTo(current);
    }

    @Test
    void anUnknownMachineIsNotFound() {
        assertThatThrownBy(() -> service.getMachine("x")).isInstanceOf(MachineNotFoundException.class);
        assertThatThrownBy(() -> service.updateMachine("x", settings("X", ALLOWED), 0)).isInstanceOf(MachineNotFoundException.class);
        assertThatThrownBy(() -> service.deleteMachine("x")).isInstanceOf(MachineNotFoundException.class);
    }

    @Test
    void savesAnOrderWithEveryMachine() {
        givenThree();
        service.changeOrder(List.of("c", "a", "b"));
        assertThat(store.savedOrder).containsExactly("c", "a", "b");
    }

    /** Missing, unknown, twice, twice instead of another, and empty. */
    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"a,b", "a,b,c,d", "a,b,c,a", "a,b,b", ""})
    void rejectsAnOrderThatIsNotEveryMachineOnce(String ids) {
        givenThree();
        List<String> order = ids == null ? null : ids.isEmpty() ? List.of() : List.of(ids.split(","));

        assertRejected("ids", () -> service.changeOrder(order));
        assertThat(store.savedOrder).isNull();
    }

    @Test
    void anAllowedAddressIsTested() {
        MachineAddress address = new MachineAddress(ALLOWED, 61208);
        assertThat(service.testAddress(address)).isEqualTo(MachineTestResult.Failed.NOT_GLANCES);
        assertThat(called).containsExactly(address);
    }

    @Test
    void anAddressThatIsNotAllowedIsNeverCalled() {
        assertRejected("address", () -> service.testAddress(new MachineAddress(NOT_ALLOWED, 61208)));
        assertThat(called).isEmpty();
    }
}
