package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.project.port.in.UploadProjectImageUseCase;
import nu.kson.portfolio.domain.DomainValidationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.UncheckedIOException;

/** Behind Cloudflare Access in production, like the rest of /api/admin. */
@Tag(name = "Admin: Images", description = "Upload project images")
@RestController
@RequestMapping("/api/admin/images")
public class AdminImageController {

    private final UploadProjectImageUseCase images;

    public AdminImageController(UploadProjectImageUseCase images) {
        this.images = images;
    }

    @Operation(summary = "Upload a project image (PNG, JPEG, WebP or GIF). Returns the path to use as imageUrl")
    @ApiResponse(responseCode = "201", description = "Saved")
    @ApiResponse(responseCode = "400", description = "Empty, too big or not an image", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "413", description = "Larger than the server accepts", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public ImageUploadResponse upload(@RequestParam(value = "file", required = false) MultipartFile file) {
        if (file == null) {
            throw new DomainValidationException("file", "No file was sent");
        }
        try {
            return new ImageUploadResponse(images.uploadImage(file.getBytes()));
        } catch (IOException e) {
            throw new UncheckedIOException("Could not read the uploaded file", e);
        }
    }
}
