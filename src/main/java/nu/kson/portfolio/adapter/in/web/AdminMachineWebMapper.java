package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.homelab.Machine;
import nu.kson.portfolio.domain.homelab.MachineAddress;
import nu.kson.portfolio.domain.homelab.MachineKind;
import nu.kson.portfolio.domain.homelab.MachineSettings;
import nu.kson.portfolio.domain.homelab.MachineTestResult;
import nu.kson.portfolio.domain.homelab.NodeMetrics;
import nu.kson.portfolio.domain.homelab.NodeStatus;

import java.util.Arrays;
import java.util.Objects;

final class AdminMachineWebMapper {

    private AdminMachineWebMapper() {
    }

    /** @param status null when the machine has not been read */
    static MachineResponse toResponse(Machine m, NodeStatus status) {
        return new MachineResponse(m.id(), m.displayName(), m.role(), m.roleEn(), m.kind().name(), m.address().host(),
                m.address().port(), m.diskMount(), m.tempSensor(), m.maySleep(), m.visible(), m.onMap(), m.tempWarn(),
                m.position(), m.version(), status == null ? null : toStatus(status));
    }

    private static MachineResponse.Status toStatus(NodeStatus status) {
        HomelabSummaryResponse.Node node = HomelabWebMapper.toNode(status);
        return new MachineResponse.Status(node.state(), node.cpuPercent(), node.memPercent(), node.diskPercent(), node.tempC(),
                node.load1(), node.uptime(), node.containersRunning(), node.lastSeen());
    }

    static MachineSettings toSettings(MachineRequest r) {
        return new MachineSettings(r.displayName(), r.role(), r.roleEn(), toKind(r.kind()), toAddress(r.address(), r.port()),
                r.diskMount(), r.tempSensor(), required("maySleep", r.maySleep()), required("visible", r.visible()),
                required("onMap", r.onMap()), Objects.requireNonNullElse(r.tempWarn(), Machine.DEFAULT_TEMP_WARN));
    }

    static long toExpectedVersion(MachineRequest request) {
        return required("version", request.version());
    }

    static MachineAddress toAddress(String address, Integer port) {
        return new MachineAddress(address, Objects.requireNonNullElse(port, MachineAddress.DEFAULT_PORT));
    }

    static MachineTestResponse toResponse(MachineTestResult result) {
        return switch (result) {
            case MachineTestResult.Failed failed -> new MachineTestResponse(failed.name(), null, null, null);
            case MachineTestResult.Answered answered -> new MachineTestResponse(null, toMetrics(answered.metrics()),
                    answered.disks().stream()
                            .map(d -> new MachineTestResponse.Disk(d.mount(), d.sizeBytes(), d.usedPercent())).toList(),
                    answered.sensors().stream()
                            .map(s -> new MachineTestResponse.Sensor(s.label(), s.tempC())).toList());
        };
    }

    private static MachineTestResponse.Metrics toMetrics(NodeMetrics m) {
        return new MachineTestResponse.Metrics(m.cpuPercent(), m.memPercent(), m.load1(),
                HomelabWebMapper.formatUptime(m.uptime()), m.containersRunning());
    }

    /** Null for anything unknown: {@link Machine} then says what it can be. */
    private static MachineKind toKind(String kind) {
        return Arrays.stream(MachineKind.values()).filter(k -> k.name().equals(kind)).findFirst().orElse(null);
    }

    /** A left out {@code visible} must never be read as true, since that would show a hidden machine to visitors. */
    private static <T> T required(String field, T value) {
        if (value == null) {
            throw new DomainValidationException(field, field + " is required");
        }
        return value;
    }
}
