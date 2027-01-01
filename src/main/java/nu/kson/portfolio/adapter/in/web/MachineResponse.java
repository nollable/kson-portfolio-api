package nu.kson.portfolio.adapter.in.web;

import java.time.Instant;

/**
 * A machine in admin, also a hidden one. Never part of a public answer, because it has the address.
 *
 * @param status null until the machine has been read for the first time
 */
public record MachineResponse(String id, String displayName, String role, String roleEn, String kind, String address,
                              int port, String diskMount, String tempSensor, boolean maySleep, boolean visible,
                              boolean onMap, int tempWarn, int position, long version, Status status) {

    /**
     * The same values as in {@link HomelabSummaryResponse.Node}, for hidden machines too. The metrics are the last known
     * ones when the machine does not answer, and null when there are none.
     *
     * @param state ONLINE, OFFLINE or RESTING
     */
    public record Status(String state, Double cpuPercent, Double memPercent, Double diskPercent, Double tempC,
                         Double load1, String uptime, Integer containersRunning, Instant lastSeen) {
    }
}
