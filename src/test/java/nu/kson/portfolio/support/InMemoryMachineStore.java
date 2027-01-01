package nu.kson.portfolio.support;

import nu.kson.portfolio.application.homelab.port.out.MachineStore;
import nu.kson.portfolio.domain.homelab.Machine;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

public final class InMemoryMachineStore implements MachineStore {

    public final List<Machine> machines = new ArrayList<>();
    public Instant importedAt;

    public InMemoryMachineStore(Machine... machines) {
        this.machines.addAll(List.of(machines));
    }

    @Override
    public List<Machine> visible() {
        return machines.stream().filter(Machine::visible).toList();
    }

    @Override
    public boolean imported() {
        return importedAt != null;
    }

    @Override
    public void importAll(List<Machine> imported, Instant at) {
        if (importedAt == null) {
            importedAt = at;
            machines.addAll(imported);
        }
    }
}
