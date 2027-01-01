package nu.kson.portfolio.support;

import nu.kson.portfolio.application.homelab.MachineVersionConflictException;
import nu.kson.portfolio.application.homelab.port.out.MachineStore;
import nu.kson.portfolio.application.homelab.port.out.MachineWriter;
import nu.kson.portfolio.domain.homelab.Machine;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.function.Function;

public final class InMemoryMachineStore implements MachineStore, MachineWriter {

    public final List<Machine> machines = new ArrayList<>();
    public Instant importedAt;
    public List<String> savedOrder;

    public InMemoryMachineStore(Machine... machines) {
        this.machines.addAll(List.of(machines));
    }

    @Override
    public List<Machine> all() {
        return List.copyOf(machines);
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

    @Override
    public Machine insert(Function<List<Machine>, Machine> newMachine) {
        Machine machine = newMachine.apply(all());
        machines.add(machine);
        return machine;
    }

    @Override
    public void update(Machine machine) {
        for (int i = 0; i < machines.size(); i++) {
            Machine old = machines.get(i);
            if (old.id().equals(machine.id()) && old.version() == machine.version()) {
                machines.set(i, new Machine(old.id(), machine.displayName(), machine.role(), machine.roleEn(), machine.kind(),
                        machine.address(), machine.diskMount(), machine.tempSensor(), machine.maySleep(), machine.visible(),
                        machine.onMap(), machine.tempWarn(), old.position(), old.version() + 1, old.uid()));
                return;
            }
        }
        throw new MachineVersionConflictException(machine.id(), machine.version(), null);
    }

    @Override
    public boolean delete(String id) {
        return machines.removeIf(machine -> machine.id().equals(id));
    }

    @Override
    public void saveOrder(List<String> ids) {
        savedOrder = List.copyOf(ids);
    }
}
