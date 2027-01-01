package nu.kson.portfolio.application.homelab.port.out;

import nu.kson.portfolio.domain.homelab.Machine;

import java.time.Instant;
import java.util.List;

public interface MachineStore {

    /** Every machine, also the hidden ones, in display order. */
    List<Machine> all();

    /** True once {@link #importAll} has been done, also when every machine has been removed since. */
    boolean imported();

    /** Saves the machines and remembers that it is done, in one transaction. Does nothing when it already was. */
    void importAll(List<Machine> machines, Instant at);
}
