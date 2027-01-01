package nu.kson.portfolio.application.homelab.port.in;

import nu.kson.portfolio.domain.homelab.Machine;
import nu.kson.portfolio.domain.homelab.MachineAddress;
import nu.kson.portfolio.domain.homelab.MachineSettings;
import nu.kson.portfolio.domain.homelab.MachineTestResult;

import java.util.List;

/** The machines as admin sees them, with addresses and hidden ones. Never for a public answer. */
public interface MachineAdminUseCase {

    /** In display order. */
    List<Machine> listMachines();

    /** Throws {@code MachineNotFoundException}, as do update and delete. */
    Machine getMachine(String id);

    /** Placed last, with an id made from the name. */
    Machine createMachine(MachineSettings settings);

    /** Throws {@code MachineVersionConflictException} when it has been changed since {@code expectedVersion}. */
    Machine updateMachine(String id, MachineSettings settings, long expectedVersion);

    /** The history of the machine is removed too. */
    void deleteMachine(String id);

    /** @param ids every machine exactly once */
    void changeOrder(List<String> ids);

    MachineTestResult testAddress(MachineAddress address);
}
