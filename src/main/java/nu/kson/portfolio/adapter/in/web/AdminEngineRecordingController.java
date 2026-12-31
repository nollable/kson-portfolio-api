package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.motorcycle.EngineRecordingVersionConflictException;
import nu.kson.portfolio.application.motorcycle.port.in.EngineRecordingAdminUseCase;
import nu.kson.portfolio.application.motorcycle.port.in.EngineRecordingAdminUseCase.Loop;
import nu.kson.portfolio.application.motorcycle.port.in.EngineRecordingAdminUseCase.RecordingDraft;
import nu.kson.portfolio.domain.DomainValidationException;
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
@Tag(name = "Admin: Engine recordings", description = "Real engine sounds. A motorcycle chooses one with engineRecordingId")
@RestController
@RequestMapping("/api/admin/engine-recordings")
public class AdminEngineRecordingController extends MotorcyclePartProblems {

    private final EngineRecordingAdminUseCase recordings;

    public AdminEngineRecordingController(EngineRecordingAdminUseCase recordings) {
        this.recordings = recordings;
    }

    @Operation(summary = "List all recordings, by name")
    @GetMapping
    public List<EngineRecordingResponse> list() {
        return recordings.listRecordings().stream().map(EngineRecordingResponse::of).toList();
    }

    @Operation(summary = "Upload a recording (MP3, WAV or OGG). The times are seconds into the file")
    @ApiResponse(responseCode = "201", description = "Saved")
    @ApiResponse(responseCode = "400", description = "Wrong format, too big, or times that do not add up", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public EngineRecordingResponse create(@RequestParam(value = "file", required = false) MultipartFile file,
                                          @RequestParam(value = "name", required = false) String name,
                                          @RequestParam(value = "start", required = false) Double start,
                                          @RequestParam(value = "loopStart", required = false) Double loopStart,
                                          @RequestParam(value = "loopEnd", required = false) Double loopEnd,
                                          @RequestParam(value = "volume", required = false) Double volume) {
        return EngineRecordingResponse.of(recordings.addRecording(name, bytes(file), loop(start, loopStart, loopEnd),
                required("volume", volume)));
    }

    @Operation(summary = "Change the name, times, volume and source. Send the version you read")
    @ApiResponse(responseCode = "200", description = "Updated, with the new version")
    @ApiResponse(responseCode = "400", description = "Validation failed, see the field property", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Recording not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Version conflict: it was changed in the meantime", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping("/{id}")
    public EngineRecordingResponse update(@PathVariable("id") UUID id, @RequestBody EngineRecordingRequest r) {
        RecordingDraft draft = new RecordingDraft(r.name(), loop(r.start(), r.loopStart(), r.loopEnd()),
                required("volume", r.volume()), r.revStart(), r.revEnd(), r.credit(), r.sourceUrl());
        return EngineRecordingResponse.of(recordings.updateRecording(id, draft, required("version", r.version())));
    }

    @Operation(summary = "Replace the file. Every motorcycle that uses the recording gets the new sound")
    @ApiResponse(responseCode = "200", description = "Replaced, with the new version")
    @ApiResponse(responseCode = "400", description = "Wrong format, too big, or times that do not add up", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Recording not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping(value = "/{id}/audio", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public EngineRecordingResponse replaceAudio(@PathVariable("id") UUID id,
                                                @RequestParam(value = "file", required = false) MultipartFile file,
                                                @RequestParam(value = "start", required = false) Double start,
                                                @RequestParam(value = "loopStart", required = false) Double loopStart,
                                                @RequestParam(value = "loopEnd", required = false) Double loopEnd) {
        return EngineRecordingResponse.of(recordings.replaceAudio(id, bytes(file), loop(start, loopStart, loopEnd)));
    }

    @Operation(summary = "Add the sound of opening the throttle, or replace the one that is there")
    @ApiResponse(responseCode = "200", description = "Saved, with the new version")
    @ApiResponse(responseCode = "400", description = "Wrong format, too big, or times that do not add up", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Recording not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping(value = "/{id}/rev", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public EngineRecordingResponse putRev(@PathVariable("id") UUID id,
                                          @RequestParam(value = "file", required = false) MultipartFile file,
                                          @RequestParam(value = "start", required = false) Double start,
                                          @RequestParam(value = "end", required = false) Double end) {
        return EngineRecordingResponse.of(recordings.putRev(id, bytes(file), required("revStart", start), required("revEnd", end)));
    }

    @Operation(summary = "Remove the sound of opening the throttle")
    @ApiResponse(responseCode = "200", description = "The recording without it")
    @ApiResponse(responseCode = "404", description = "Recording not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @DeleteMapping("/{id}/rev")
    public EngineRecordingResponse removeRev(@PathVariable("id") UUID id) {
        return EngineRecordingResponse.of(recordings.removeRev(id));
    }

    @Operation(summary = "Delete a recording and its files. Motorcycles that use it go back to their simple sound")
    @ApiResponse(responseCode = "204", description = "Deleted")
    @ApiResponse(responseCode = "404", description = "Recording not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable("id") UUID id) {
        recordings.deleteRecording(id);
    }

    @ExceptionHandler
    public ResponseEntity<ProblemDetail> handleVersionConflict(EngineRecordingVersionConflictException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
        problem.setTitle("Version conflict");
        return ResponseEntity.status(HttpStatus.CONFLICT).body(problem);
    }

    private static Loop loop(Double start, Double loopStart, Double loopEnd) {
        return new Loop(required("start", start), required("loopStart", loopStart), required("loopEnd", loopEnd));
    }

    private static <T> T required(String field, T value) {
        if (value == null) {
            throw new DomainValidationException(field, field + " is required");
        }
        return value;
    }
}
