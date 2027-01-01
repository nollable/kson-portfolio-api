package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.homelab.MachineNotFoundException;
import nu.kson.portfolio.application.homelab.MachineVersionConflictException;
import nu.kson.portfolio.application.homelab.port.in.GetNodeReadingsUseCase;
import nu.kson.portfolio.application.homelab.port.in.MachineAdminUseCase;
import nu.kson.portfolio.domain.homelab.Machine;
import nu.kson.portfolio.domain.homelab.NodeStatus;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;

@Tag(name = "Admin: Machines", description = "Manage the homelab machines, hidden included. Behind Cloudflare Access in production.")
@RestController
@RequestMapping("/api/admin/machines")
public class AdminMachineController {

    private final MachineAdminUseCase machines;
    private final GetNodeReadingsUseCase readings;

    public AdminMachineController(MachineAdminUseCase machines, GetNodeReadingsUseCase readings) {
        this.machines = machines;
        this.readings = readings;
    }

    @Operation(summary = "List all machines in order, hidden included, with their last readings")
    @GetMapping
    public List<MachineResponse> list() {
        List<NodeStatus> read = readings.getNodeReadings().nodes();
        return machines.listMachines().stream().map(machine -> withStatus(machine, read)).toList();
    }

    @Operation(summary = "Get a machine, hidden included")
    @ApiResponse(responseCode = "200", description = "The machine")
    @ApiResponse(responseCode = "404", description = "Machine not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @GetMapping("/{id}")
    public MachineResponse get(@PathVariable("id") String id) {
        return withStatus(machines.getMachine(id), readings.getNodeReadings().nodes());
    }

    /** The status is null, since the machine has not been read. Values from a removed one with the same id are not its own. */
    @Operation(summary = "Create a machine, placed last. The id is made from the name. The version in the body is ignored")
    @ApiResponse(responseCode = "201", description = "Created, with Location header")
    @ApiResponse(responseCode = "400", description = "Validation failed, see the field property. It is machines when there are 12 already", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PostMapping
    public ResponseEntity<MachineResponse> create(@RequestBody MachineRequest request) {
        Machine machine = machines.createMachine(AdminMachineWebMapper.toSettings(request));
        return ResponseEntity.created(URI.create("/api/admin/machines/" + machine.id()))
                .body(AdminMachineWebMapper.toResponse(machine, null));
    }

    @Operation(summary = "Update a machine. Send the version you read. The id never changes")
    @ApiResponse(responseCode = "200", description = "Updated, with the new version")
    @ApiResponse(responseCode = "400", description = "Validation failed, or version missing", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Machine not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Version conflict: it was changed in the meantime", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping("/{id}")
    public MachineResponse update(@PathVariable("id") String id, @RequestBody MachineRequest request) {
        Machine machine = machines.updateMachine(id, AdminMachineWebMapper.toSettings(request),
                AdminMachineWebMapper.toExpectedVersion(request));
        return withStatus(machine, readings.getNodeReadings().nodes());
    }

    @Operation(summary = "Delete a machine with all its history")
    @ApiResponse(responseCode = "204", description = "Deleted")
    @ApiResponse(responseCode = "404", description = "Machine not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable("id") String id) {
        machines.deleteMachine(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Change the order. Send the id of every machine exactly once")
    @ApiResponse(responseCode = "204", description = "Saved")
    @ApiResponse(responseCode = "400", description = "An id is missing, unknown or listed twice. Nothing was changed", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping("/order")
    public ResponseEntity<Void> changeOrder(@RequestBody MachineOrderRequest request) {
        machines.changeOrder(request.ids());
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Call an address and see if Glances 4 answers. Nothing is saved")
    @ApiResponse(responseCode = "200", description = "What it answered, or an error code: UNREACHABLE, NOT_GLANCES or WRONG_VERSION")
    @ApiResponse(responseCode = "400", description = "The address is not allowed. Nothing was called", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PostMapping("/test")
    public MachineTestResponse test(@RequestBody MachineTestRequest request) {
        return AdminMachineWebMapper.toResponse(
                machines.testAddress(AdminMachineWebMapper.toAddress(request.address(), request.port())));
    }

    /** Null until this very machine has been read: a cached reading can be from a removed one with the same id. */
    private static MachineResponse withStatus(Machine machine, List<NodeStatus> read) {
        NodeStatus status = read.stream().filter(node -> node.id().equals(machine.id()) && node.machineUid() == machine.uid())
                .findFirst().orElse(null);
        return AdminMachineWebMapper.toResponse(machine, status);
    }

    @ExceptionHandler(MachineNotFoundException.class)
    ResponseEntity<ProblemDetail> handleNotFound(MachineNotFoundException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        problem.setTitle("Not found");
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(problem);
    }

    @ExceptionHandler(MachineVersionConflictException.class)
    ResponseEntity<ProblemDetail> handleVersionConflict(MachineVersionConflictException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
        problem.setTitle("Version conflict");
        if (ex.getCurrentVersion() != null) {
            problem.setProperty("currentVersion", ex.getCurrentVersion());
        }
        return ResponseEntity.status(HttpStatus.CONFLICT).body(problem);
    }
}
