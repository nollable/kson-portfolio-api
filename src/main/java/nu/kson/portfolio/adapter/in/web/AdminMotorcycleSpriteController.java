package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.motorcycle.port.in.MotorcycleSpriteAdminUseCase;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.motorcycle.Lamp;
import nu.kson.portfolio.domain.motorcycle.Wheels;
import nu.kson.portfolio.domain.project.Slug;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.Optional;

/** Behind Cloudflare Access in production, like the rest of /api/admin. */
@Tag(name = "Admin: Motorcycle sprite", description = "The pixel picture in the garage, and where its headlight and wheels are")
@RestController
@RequestMapping("/api/admin/motorcycles/{slug}/sprite")
public class AdminMotorcycleSpriteController extends MotorcyclePartProblems {

    private final MotorcycleSpriteAdminUseCase sprites;

    public AdminMotorcycleSpriteController(MotorcycleSpriteAdminUseCase sprites) {
        this.sprites = sprites;
    }

    @Operation(summary = "Upload a new sprite, a PNG of exactly 120x64 pixels. Send all four lamp values or none")
    @ApiResponse(responseCode = "200", description = "The new current sprite")
    @ApiResponse(responseCode = "400", description = "Wrong format or size, or the lamp is outside it", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Motorcycle not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "413", description = "Larger than the server accepts", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public SpriteResponse replace(@PathVariable("slug") String slug,
                                  @RequestParam(value = "file", required = false) MultipartFile file,
                                  @RequestParam(value = "lampX", required = false) Integer x,
                                  @RequestParam(value = "lampY", required = false) Integer y,
                                  @RequestParam(value = "lampW", required = false) Integer w,
                                  @RequestParam(value = "lampH", required = false) Integer h) {
        return MotorcycleWebMapper.toSprite(
                sprites.replaceSprite(Slug.of(slug), bytes(file), Lamp.ofNullable(x, y, w, h)));
    }

    /** Optional, since a plain null would give an empty body, which is not JSON. */
    @Operation(summary = "Move the lamp, or remove it by sending null. Answers with the lamp as it was saved")
    @ApiResponse(responseCode = "200", description = "The lamp, or null")
    @ApiResponse(responseCode = "400", description = "The lamp is outside the sprite", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Motorcycle not found, or it has no sprite", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping("/lamp")
    public Optional<LampResponse> moveLamp(@PathVariable("slug") String slug,
                                           @RequestBody(required = false) LampRequest request) {
        Lamp lamp = toLamp(request);
        sprites.moveLamp(Slug.of(slug), lamp);
        return Optional.ofNullable(MotorcycleWebMapper.toLamp(lamp));
    }

    /** Optional for the same reason as the lamp. */
    @Operation(summary = "Move the wheels, or remove them by sending null. Answers with the wheels as they were saved")
    @ApiResponse(responseCode = "200", description = "The wheels, or null")
    @ApiResponse(responseCode = "400", description = "The wheels are outside the sprite", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Motorcycle not found, or it has no sprite", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping("/wheels")
    public Optional<WheelsResponse> moveWheels(@PathVariable("slug") String slug,
                                               @RequestBody(required = false) WheelsRequest request) {
        Wheels wheels = toWheels(request);
        sprites.moveWheels(Slug.of(slug), wheels);
        return Optional.ofNullable(MotorcycleWebMapper.toWheels(wheels));
    }

    @Operation(summary = "Remove the sprite, so that the drawing for the fallback shape is shown")
    @ApiResponse(responseCode = "204", description = "Removed")
    @ApiResponse(responseCode = "404", description = "Motorcycle not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable("slug") String slug) {
        sprites.removeSprite(Slug.of(slug));
    }

    /** Only null removes the lamp. An object without values is a mistake. */
    private static Lamp toLamp(LampRequest request) {
        if (request == null) {
            return null;
        }
        Lamp lamp = Lamp.ofNullable(request.x(), request.y(), request.w(), request.h());
        if (lamp == null) {
            throw new DomainValidationException("lampX", "The lamp needs x, y, w and h. Send null to remove it");
        }
        return lamp;
    }

    /** Only null removes the wheels. An object without values is a mistake. */
    private static Wheels toWheels(WheelsRequest request) {
        if (request == null) {
            return null;
        }
        Wheels wheels = Wheels.ofNullable(request.rearX(), request.rearY(), request.frontX(), request.frontY(), request.radius());
        if (wheels == null) {
            throw new DomainValidationException("rearX", "The wheels need both hubs and the radius. Send null to remove them");
        }
        return wheels;
    }
}
