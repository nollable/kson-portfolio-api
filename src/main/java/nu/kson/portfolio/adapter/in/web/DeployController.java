package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.deploy.port.in.GetDeployHistoryUseCase;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

@Tag(name = "Deploys", description = "Latest runs of the deploy workflow on GitHub Actions, cached.")
@RestController
@RequestMapping("/api/deploys")
public class DeployController {

    private final GetDeployHistoryUseCase deploys;

    public DeployController(GetDeployHistoryUseCase deploys) {
        this.deploys = deploys;
    }

    @Operation(summary = "Latest deploys, newest first. Always 200, available is false when GitHub cannot be reached")
    @GetMapping
    public ResponseEntity<DeployHistoryResponse> history() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(1)).cachePublic())
                .body(DeployWebMapper.toResponse(deploys.getDeployHistory()));
    }
}
