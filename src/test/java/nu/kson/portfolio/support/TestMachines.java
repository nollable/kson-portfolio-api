package nu.kson.portfolio.support;

import nu.kson.portfolio.domain.homelab.Machine;
import nu.kson.portfolio.domain.homelab.MachineAddress;
import nu.kson.portfolio.domain.homelab.MachineKind;
import nu.kson.portfolio.domain.homelab.NodeMetrics;
import nu.kson.portfolio.domain.homelab.NodeState;
import nu.kson.portfolio.domain.homelab.NodeStatus;

import java.time.Instant;

/** Machines with addresses from the documentation network 192.0.2.0/24, and what they answer. */
public final class TestMachines {

    private TestMachines() {
    }

    public static Machine machine(String id) {
        return at(id, "192.0.2.10", 61208);
    }

    public static Machine at(String id, String host, int port) {
        return create(id, "Name " + id, "Role " + id, MachineKind.PI, host, port, false, true, 0);
    }

    public static Machine hidden(String id) {
        return create(id, "Name " + id, "Role " + id, MachineKind.PI, "192.0.2.30", 61208, false, false, 0);
    }

    /** A laptop that may be turned off. */
    public static Machine sleeper(String id) {
        return create(id, "Name " + id, "Role " + id, MachineKind.LAPTOP, "192.0.2.20", 61208, true, true, 0);
    }

    public static Machine create(String id, String name, String role, MachineKind kind, String host, int port,
                                 boolean maySleep, boolean visible, int position) {
        return new Machine(id, name, role, null, kind, new MachineAddress(host, port), "/etc/hostname", "cpu_thermal 0",
                maySleep, visible, true, 65, position, 0);
    }

    /** As the database gives it back. */
    public static Machine saved(Machine machine, long uid) {
        return new Machine(machine.id(), machine.displayName(), machine.role(), machine.roleEn(), machine.kind(), machine.address(),
                machine.diskMount(), machine.tempSensor(), machine.maySleep(), machine.visible(), machine.onMap(),
                machine.tempWarn(), machine.position(), machine.version(), uid);
    }

    public static NodeStatus online(String id, String name, String role, NodeMetrics metrics, Instant lastSeen) {
        return new NodeStatus(id, name, role, null, MachineKind.PI, NodeState.ONLINE,
                65, true, true, metrics, lastSeen);
    }

    public static NodeStatus offline(String id, String name, String role) {
        return new NodeStatus(id, name, role, null, MachineKind.PI, NodeState.OFFLINE,
                65, true, true, null, null);
    }
}
