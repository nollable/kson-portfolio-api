package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import nu.kson.portfolio.application.stats.port.in.RecordGameRoundUseCase;
import nu.kson.portfolio.domain.stats.Game;
import nu.kson.portfolio.domain.stats.GameRound;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Game rounds", description = "Rounds played in the site's games, for the statistics.")
@RestController
@RequestMapping("/api/game-rounds")
public class GameRoundController {

    private final RecordGameRoundUseCase rounds;

    public GameRoundController(RecordGameRoundUseCase rounds) {
        this.rounds = rounds;
    }

    @Operation(summary = "Report a round: once when it starts, and again with the same id when it ends")
    @ApiResponse(responseCode = "204", description = "Stored, or ignored as a bot or the site owner")
    @ApiResponse(responseCode = "400", description = "Unknown game, or malformed round, track or bike", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PostMapping
    public ResponseEntity<Void> record(@RequestBody GameRoundRequest body, HttpServletRequest request) {
        rounds.record(new GameRound(body.round(), Game.of(body.game()), body.track(), body.bike(), body.seconds(),
                body.finished()), ClientRequests.from(request, null, null, body.session()));
        return ResponseEntity.noContent().build();
    }
}
