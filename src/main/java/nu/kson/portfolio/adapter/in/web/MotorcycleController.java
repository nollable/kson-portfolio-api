package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.motorcycle.port.in.MotorcycleQueryUseCase;
import nu.kson.portfolio.domain.project.Slug;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Tag(name = "Motorcycles", description = "The motorcycle garage. Hidden motorcycles and their log are left out.")
@RestController
@RequestMapping("/api")
public class MotorcycleController {

    private final MotorcycleQueryUseCase motorcycles;

    public MotorcycleController(MotorcycleQueryUseCase motorcycles) {
        this.motorcycles = motorcycles;
    }

    @Operation(summary = "List the motorcycles: those in the garage in order, then the sold ones with the latest sale first")
    @GetMapping("/motorcycles")
    public List<MotorcycleCardResponse> list() {
        return motorcycles.listPublicMotorcycles().stream().map(MotorcycleWebMapper::toCard).toList();
    }

    @Operation(summary = "Get a motorcycle with its gallery and build log")
    @ApiResponse(responseCode = "200", description = "The motorcycle")
    @ApiResponse(responseCode = "400", description = "Invalid slug")
    @ApiResponse(responseCode = "404", description = "Missing or hidden")
    @GetMapping("/motorcycles/{slug}")
    public MotorcycleDetailResponse get(@PathVariable("slug") String slug) {
        return MotorcycleWebMapper.toDetail(motorcycles.getPublicMotorcycle(Slug.of(slug)));
    }

    @Operation(summary = "The latest log entries, newest first. limit is clamped to 1 to 10")
    @GetMapping("/motorcycle-log")
    public List<LatestLogEntryResponse> latestLog(@RequestParam(value = "limit", defaultValue = "3") int limit) {
        return motorcycles.latestPublicLogEntries(limit).stream().map(MotorcycleWebMapper::toLatest).toList();
    }
}
