package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.motorcycle.SoundVersionConflictException;
import nu.kson.portfolio.application.motorcycle.port.in.SoundAdminUseCase;
import nu.kson.portfolio.application.motorcycle.port.in.SoundAdminUseCase.EnginePart;
import nu.kson.portfolio.application.motorcycle.port.in.SoundAdminUseCase.Loop;
import nu.kson.portfolio.application.motorcycle.port.in.SoundAdminUseCase.PartDraft;
import nu.kson.portfolio.application.motorcycle.port.in.SoundAdminUseCase.SoundDraft;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.motorcycle.SoundCategory;
import nu.kson.portfolio.domain.motorcycle.SoundPlacement;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

/** Behind Cloudflare Access in production, like the rest of /api/admin. */
@Tag(name = "Admin: Sounds", description = "The sound library. A motorcycle chooses an engine with engineRecordingId")
@RestController
@RequestMapping("/api/admin/sounds")
public class AdminSoundController extends MotorcyclePartProblems {

    private final SoundAdminUseCase sounds;

    public AdminSoundController(SoundAdminUseCase sounds) {
        this.sounds = sounds;
    }

    @Operation(summary = "List all sounds, by name")
    @GetMapping
    public List<SoundClipResponse> list() {
        return sounds.listSounds().stream().map(SoundClipResponse::of).toList();
    }

    @Operation(summary = "Upload a recording (MP3, WAV or OGG). The times are seconds into the file")
    @ApiResponse(responseCode = "201", description = "Saved")
    @ApiResponse(responseCode = "400", description = "Wrong format, too big, or times that do not add up", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public SoundClipResponse create(@RequestParam(value = "file", required = false) MultipartFile file,
                                          @RequestParam(value = "name", required = false) String name,
                                          @RequestParam(value = "category", required = false) SoundCategory category,
                                          @RequestParam(value = "placement", required = false) SoundPlacement placement,
                                          @RequestParam(value = "start", required = false) Double start,
                                          @RequestParam(value = "startEnd", required = false) Double startEnd,
                                          @RequestParam(value = "loopStart", required = false) Double loopStart,
                                          @RequestParam(value = "loopEnd", required = false) Double loopEnd,
                                          @RequestParam(value = "volume", required = false) Double volume,
                                          @RequestParam(value = "revStart", required = false) Double revStart,
                                          @RequestParam(value = "revEnd", required = false) Double revEnd,
                                          @RequestParam(value = "leaveStart", required = false) Double leaveStart,
                                          @RequestParam(value = "leaveEnd", required = false) Double leaveEnd,
                                          @RequestParam(value = "credit", required = false) String credit,
                                          @RequestParam(value = "sourceUrl", required = false) String sourceUrl) {
        return SoundClipResponse.of(sounds.addSound(new SoundDraft(name, category, placement,
                loop(start, startEnd, loopStart, loopEnd), required("volume", volume),
                part(null, revStart, revEnd), part(null, leaveStart, leaveEnd), credit, sourceUrl), bytes(file)));
    }

    @Operation(summary = "Change the name, times, volume and source. Send the version you read")
    @ApiResponse(responseCode = "200", description = "Updated, with the new version")
    @ApiResponse(responseCode = "400", description = "Validation failed, see the field property", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Recording not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Version conflict: it was changed in the meantime", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping("/{id}")
    public SoundClipResponse update(@PathVariable("id") UUID id, @RequestBody SoundClipRequest r) {
        SoundDraft draft = new SoundDraft(r.name(), r.category(), r.placement(), loop(r.start(), r.startEnd(), r.loopStart(), r.loopEnd()),
                required("volume", r.volume()), part(r.rev()), part(r.leave()), r.credit(), r.sourceUrl());
        return SoundClipResponse.of(sounds.updateSound(id, draft, required("version", r.version())));
    }

    @Operation(summary = "Replace the file. Every motorcycle that uses the recording gets the new sound")
    @ApiResponse(responseCode = "200", description = "Replaced, with the new version")
    @ApiResponse(responseCode = "400", description = "Wrong format, too big, or times that do not add up", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Recording not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping(value = "/{id}/audio", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public SoundClipResponse replaceAudio(@PathVariable("id") UUID id,
                                                @RequestParam(value = "file", required = false) MultipartFile file,
                                                @RequestParam(value = "start", required = false) Double start,
                                                @RequestParam(value = "startEnd", required = false) Double startEnd,
                                          @RequestParam(value = "loopStart", required = false) Double loopStart,
                                                @RequestParam(value = "loopEnd", required = false) Double loopEnd) {
        return SoundClipResponse.of(sounds.replaceAudio(id, bytes(file), loop(start, startEnd, loopStart, loopEnd)));
    }

    @Operation(summary = "Give the rev or leave of an engine a file of its own")
    @ApiResponse(responseCode = "200", description = "Saved, with the new version")
    @ApiResponse(responseCode = "400", description = "Wrong format, too big, or not an engine", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Recording not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping(value = "/{id}/parts/{part}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public SoundClipResponse putPart(@PathVariable("id") UUID id, @PathVariable("part") EnginePart part,
                                     @RequestParam(value = "file", required = false) MultipartFile file,
                                     @RequestParam(value = "start", required = false) Double start,
                                     @RequestParam(value = "end", required = false) Double end) {
        return SoundClipResponse.of(sounds.putPart(id, part, bytes(file), required("partStart", start), required("partEnd", end)));
    }

    @Operation(summary = "Delete a recording and its files. Motorcycles that use it go back to their simple sound")
    @ApiResponse(responseCode = "204", description = "Deleted")
    @ApiResponse(responseCode = "404", description = "Recording not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable("id") UUID id) {
        sounds.deleteSound(id);
    }

    @ExceptionHandler
    public ResponseEntity<ProblemDetail> handleVersionConflict(SoundVersionConflictException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
        problem.setTitle("Version conflict");
        return ResponseEntity.status(HttpStatus.CONFLICT).body(problem);
    }

    private static Loop loop(Double start, Double startEnd, Double loopStart, Double loopEnd) {
        return new Loop(required("start", start), startEnd, required("loopStart", loopStart), required("loopEnd", loopEnd));
    }

    private static PartDraft part(SoundClipRequest.Part p) {
        return p == null ? null : new PartDraft(p.audioUrl(), required("partStart", p.start()), required("partEnd", p.end()));
    }

    /** Both times, or none when the engine does not have the part. */
    private static PartDraft part(String audioUrl, Double start, Double end) {
        return start == null && end == null ? null
                : new PartDraft(audioUrl, required("partStart", start), required("partEnd", end));
    }

    private static <T> T required(String field, T value) {
        if (value == null) {
            throw new DomainValidationException(field, field + " is required");
        }
        return value;
    }
}
