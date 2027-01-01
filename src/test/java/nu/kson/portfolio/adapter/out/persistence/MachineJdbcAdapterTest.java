package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.TestcontainersConfiguration;
import nu.kson.portfolio.application.homelab.MachineImport;
import nu.kson.portfolio.domain.homelab.AllowedNetworks;
import nu.kson.portfolio.domain.homelab.Machine;
import nu.kson.portfolio.domain.homelab.MachineAddress;
import nu.kson.portfolio.domain.homelab.MachineKind;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import static nu.kson.portfolio.support.TestMachines.create;
import static nu.kson.portfolio.support.TestMachines.machine;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Against Postgres in Testcontainers. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class MachineJdbcAdapterTest {

    private static final Instant NOW = Instant.parse("2026-01-01T10:00:00Z");
    private static final List<Machine> CONFIGURED = List.of(machine("homelab-pi5"), machine("ha-pi4"));

    private final MachineJdbcAdapter store;
    private final JdbcClient jdbc;

    @Autowired
    MachineJdbcAdapterTest(MachineJdbcAdapter store, JdbcClient jdbc) {
        this.store = store;
        this.jdbc = jdbc;
    }

    @BeforeEach
    void emptyTables() {
        jdbc.sql("truncate machine, machine_import").update();
    }

    /** What happens when the application starts. */
    private void start() {
        new MachineImport(store, AllowedNetworks.parse(List.of("192.0.2.0/24")), Clock.fixed(NOW, ZoneOffset.UTC))
                .runOnce(() -> CONFIGURED);
    }

    private List<String> ids() {
        return store.all().stream().map(Machine::id).toList();
    }

    @Test
    void theFirstStartMovesTheMachines() {
        assertThat(store.imported()).isFalse();
        start();
        assertThat(store.imported()).isTrue();
        assertThat(ids()).containsExactlyInAnyOrder("homelab-pi5", "ha-pi4");
    }

    @Test
    void theSecondStartChangesNothing() {
        start();
        jdbc.sql("update machine set display_name = 'Eget namn' where id = 'ha-pi4'").update();
        jdbc.sql("delete from machine where id = 'homelab-pi5'").update();

        start();

        assertThat(store.all()).extracting(Machine::displayName).containsExactly("Eget namn");
    }

    @Test
    void theMachinesDoNotComeBackWhenAllHaveBeenRemoved() {
        start();
        jdbc.sql("delete from machine").update();

        start();

        assertThat(store.all()).isEmpty();
    }

    @Test
    void nothingIsSavedWhenOneOfTheMachinesCannotBe() {
        assertThatThrownBy(() -> store.importAll(List.of(machine("twice"), machine("twice")), NOW))
                .isInstanceOf(DuplicateKeyException.class);

        assertThat(store.imported()).isFalse();
        assertThat(store.all()).isEmpty();
    }

    @Test
    void everythingIsReadBackAsItWasSaved() {
        Machine laptop = new Machine("laptop", "Räksmörgås", "Utveckling", "Development", MachineKind.LAPTOP,
                new MachineAddress("192.0.2.20", 61300), "/", "Package id 0", true, true, false, 80, 3, 7);
        Machine bare = new Machine("bare", "Bare", null, null, MachineKind.SERVER,
                new MachineAddress("192.0.2.21", 61208), null, null, false, true, true, 65, 4, 0);

        store.importAll(List.of(laptop, bare), NOW);

        assertThat(store.all()).usingRecursiveFieldByFieldElementComparatorIgnoringFields("uid").containsExactly(laptop, bare);
    }

    @Test
    void aNewMachineNeverGetsTheUidOfARemovedOneWithTheSameId() {
        store.insert(existing -> machine("again"));
        long removed = store.all().getFirst().uid();
        store.delete("again");
        store.insert(existing -> machine("again"));

        assertThat(removed).isPositive();
        assertThat(store.all().getFirst().uid()).isGreaterThan(removed);
    }

    @Test
    void theOrderIsThePositionAndHiddenOnesAreIncluded() {
        store.importAll(List.of(
                create("last", "Last", "", MachineKind.PI, "192.0.2.10", 61208, false, true, 2),
                create("hidden", "Hidden", "", MachineKind.PI, "192.0.2.10", 61208, false, false, 1),
                create("first", "First", "", MachineKind.PI, "192.0.2.10", 61208, false, true, 0)), NOW);

        assertThat(ids()).containsExactly("first", "hidden", "last");
    }
}
