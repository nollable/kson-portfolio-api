package nu.kson.portfolio.application.homelab.port.out;

import nu.kson.portfolio.domain.homelab.MachineAddress;
import nu.kson.portfolio.domain.homelab.MachineTestResult;

/** Calls an address once. A machine that does not answer is a result, not an error. */
public interface MachineTester {

    /** Throws {@code DomainValidationException} without calling anything when the address is not allowed. */
    MachineTestResult test(MachineAddress address);
}
