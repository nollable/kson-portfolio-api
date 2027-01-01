package nu.kson.portfolio.application.homelab.port.out;

import nu.kson.portfolio.domain.homelab.Machine;

import java.util.List;
import java.util.function.Function;

/** Every method is one transaction, which is committed when the method returns. */
public interface MachineWriter {

    /**
     * @param newMachine gets every machine there is, and returns the one to add. No other machine is added in the
     *                   meantime. When it throws, nothing is saved
     */
    Machine insert(Function<List<Machine>, Machine> newMachine);

    /**
     * Saves everything but the position, and increments the version. Throws {@code MachineVersionConflictException}
     * if the version in {@code machine} is no longer the stored one.
     */
    void update(Machine machine);

    /** Removes the machine and all its history. False when there was no such machine. */
    boolean delete(String id);

    /**
     * Throws {@code DomainValidationException} and changes nothing when {@code ids} is not every machine.
     * The version stays, since the order is not part of what the form saves.
     */
    void saveOrder(List<String> ids);
}
