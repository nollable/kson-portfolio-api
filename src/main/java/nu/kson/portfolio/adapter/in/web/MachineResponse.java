package nu.kson.portfolio.adapter.in.web;

/** A machine in admin, also a hidden one. Never part of a public answer, because it has the address. */
public record MachineResponse(String id, String displayName, String role, String roleEn, String kind, String address,
                              int port, String diskMount, String tempSensor, boolean maySleep, boolean visible,
                              boolean onMap, int tempWarn, int position, long version) {
}
