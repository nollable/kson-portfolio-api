package nu.kson.portfolio.domain.homelab;

/** What is filled in about a machine in admin. {@link Machine} explains the fields and checks them. */
public record MachineSettings(String displayName, String role, String roleEn, MachineKind kind, MachineAddress address,
                              String diskMount, String tempSensor, boolean maySleep, boolean visible, boolean onMap,
                              int tempWarn) {

    public Machine toMachine(String id, int position, long version) {
        return new Machine(id, displayName, role, roleEn, kind, address, diskMount, tempSensor, maySleep, visible, onMap,
                tempWarn, position, version);
    }
}
