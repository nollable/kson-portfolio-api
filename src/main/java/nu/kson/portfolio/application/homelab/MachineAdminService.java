package nu.kson.portfolio.application.homelab;

import nu.kson.portfolio.application.homelab.port.in.MachineAdminUseCase;
import nu.kson.portfolio.application.homelab.port.out.MachineStore;
import nu.kson.portfolio.application.homelab.port.out.MachineTester;
import nu.kson.portfolio.application.homelab.port.out.MachineWriter;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.homelab.AllowedNetworks;
import nu.kson.portfolio.domain.homelab.Machine;
import nu.kson.portfolio.domain.homelab.MachineAddress;
import nu.kson.portfolio.domain.homelab.MachineId;
import nu.kson.portfolio.domain.homelab.MachineSettings;
import nu.kson.portfolio.domain.homelab.MachineTestResult;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

public class MachineAdminService implements MachineAdminUseCase {

    public static final int MAX_MACHINES = 12;

    private final MachineStore store;
    private final MachineWriter writer;
    private final MachineTester tester;
    private final AllowedNetworks networks;

    public MachineAdminService(MachineStore store, MachineWriter writer, MachineTester tester, AllowedNetworks networks) {
        this.store = store;
        this.writer = writer;
        this.tester = tester;
        this.networks = networks;
    }

    @Override
    public List<Machine> listMachines() {
        return store.all();
    }

    @Override
    public Machine getMachine(String id) {
        return store.all().stream().filter(machine -> machine.id().equals(id)).findFirst()
                .orElseThrow(() -> new MachineNotFoundException(id));
    }

    @Override
    public Machine createMachine(MachineSettings settings) {
        return writer.insert(existing -> {
            if (existing.size() >= MAX_MACHINES) {
                throw new DomainValidationException("machines",
                        "There can be at most " + MAX_MACHINES + " machines. Remove one first");
            }
            int last = existing.stream().mapToInt(Machine::position).max().orElse(-1);
            return allowed(settings.toMachine(MachineId.fromName(settings.displayName(), ids(existing)), last + 1, 0));
        });
    }

    @Override
    public Machine updateMachine(String id, MachineSettings settings, long expectedVersion) {
        Machine existing = getMachine(id);
        if (existing.version() != expectedVersion) {
            throw new MachineVersionConflictException(id, expectedVersion, existing.version());
        }
        writer.update(allowed(settings.toMachine(id, existing.position(), expectedVersion)));
        return getMachine(id);
    }

    @Override
    public void deleteMachine(String id) {
        if (!writer.delete(id)) {
            throw new MachineNotFoundException(id);
        }
    }

    @Override
    public void changeOrder(List<String> ids) {
        if (ids == null) {
            throw new DomainValidationException("ids", "ids is required");
        }
        Set<String> missing = ids(store.all());
        for (String id : ids) {
            if (!missing.remove(id)) {
                throw new DomainValidationException("ids", "Unknown machine, or listed twice: " + id);
            }
        }
        if (!missing.isEmpty()) {
            throw new DomainValidationException("ids", "Missing from the order: " + String.join(", ", missing));
        }
        writer.saveOrder(ids);
    }

    @Override
    public MachineTestResult testAddress(MachineAddress address) {
        networks.check(address);
        return tester.test(address);
    }

    private Machine allowed(Machine machine) {
        networks.check(machine.address());
        return machine;
    }

    private static Set<String> ids(List<Machine> machines) {
        return machines.stream().map(Machine::id).collect(Collectors.toCollection(HashSet::new));
    }
}
