package nu.kson.portfolio.application.homelab;

import nu.kson.portfolio.application.homelab.port.out.MachineStore;
import nu.kson.portfolio.domain.homelab.AllowedNetworks;
import nu.kson.portfolio.domain.homelab.Machine;

import java.time.Clock;
import java.util.List;
import java.util.function.Supplier;

/** Moves the machines from the configuration to the database, a single time. After that they belong to admin. */
public class MachineImport {

    private final MachineStore store;
    private final AllowedNetworks networks;
    private final Clock clock;

    public MachineImport(MachineStore store, AllowedNetworks networks, Clock clock) {
        this.store = store;
        this.networks = networks;
        this.clock = clock;
    }

    /**
     * All of them or none: when one is not valid nothing is saved, and the next start tries again.
     *
     * @param configured only read when the import has not been done, so the configuration can be emptied afterwards
     */
    public void runOnce(Supplier<List<Machine>> configured) {
        if (store.imported()) {
            return;
        }
        List<Machine> machines = configured.get();
        machines.forEach(machine -> networks.check(machine.address()));
        store.importAll(machines, clock.instant());
    }
}
