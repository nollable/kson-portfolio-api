package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.motorcycle.port.in.MotorcycleImageAdminUseCase;
import nu.kson.portfolio.application.motorcycle.port.in.MotorcycleImageAdminUseCase.ImageTexts;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.motorcycle.ImageVisibility;
import nu.kson.portfolio.domain.project.Slug;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.Arrays;
import java.util.List;
import java.util.UUID;

/** Behind Cloudflare Access in production, like the rest of /api/admin. */
@Tag(name = "Admin: Motorcycle images", description = "The gallery of a motorcycle")
@RestController
@RequestMapping("/api/admin/motorcycles/{slug}/images")
public class AdminMotorcycleImageController extends MotorcyclePartProblems {

    private final MotorcycleImageAdminUseCase images;

    public AdminMotorcycleImageController(MotorcycleImageAdminUseCase images) {
        this.images = images;
    }

    @Operation(summary = "Upload a photo, last in the gallery. Only WebP without metadata, since a photo can tell where it was taken")
    @ApiResponse(responseCode = "201", description = "Saved")
    @ApiResponse(responseCode = "400", description = "Empty, too big, not WebP, or has EXIF or XMP", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Motorcycle not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "413", description = "Larger than the server accepts", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public MotorcycleImageResponse upload(@PathVariable("slug") String slug,
                                          @RequestParam(value = "file", required = false) MultipartFile file) {
        return MotorcycleWebMapper.toImage(images.addImage(Slug.of(slug), bytes(file)));
    }

    @Operation(summary = "Save the whole gallery: every image once, in order, at most one of them the cover")
    @ApiResponse(responseCode = "204", description = "Saved")
    @ApiResponse(responseCode = "400", description = "Validation failed, see the field property", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Motorcycle not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void update(@PathVariable("slug") String slug, @RequestBody List<GalleryImageRequest> request) {
        images.updateGallery(Slug.of(slug), request.stream().map(AdminMotorcycleImageController::toTexts).toList());
    }

    @Operation(summary = "Give an image a new file, for example cropped or rotated. The texts, cover, order and log stay")
    @ApiResponse(responseCode = "200", description = "Replaced, with the new address and size")
    @ApiResponse(responseCode = "400", description = "Empty, too big, not WebP, or has EXIF or XMP", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Motorcycle or image not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "413", description = "Larger than the server accepts", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping(value = "/{id}/file", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public MotorcycleImageResponse replace(@PathVariable("slug") String slug, @PathVariable("id") UUID id,
                                           @RequestParam(value = "file", required = false) MultipartFile file) {
        return MotorcycleWebMapper.toImage(images.replaceImage(Slug.of(slug), id, bytes(file)));
    }

    @Operation(summary = "Delete an image, from the log as well")
    @ApiResponse(responseCode = "204", description = "Deleted")
    @ApiResponse(responseCode = "404", description = "Motorcycle or image not found", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable("slug") String slug, @PathVariable("id") UUID id) {
        images.deleteImage(Slug.of(slug), id);
    }

    private static ImageTexts toTexts(GalleryImageRequest image) {
        if (image == null || image.id() == null) {
            throw new DomainValidationException("images", "Every image needs an id");
        }
        return new ImageTexts(image.id(), image.alt(), image.altEn(), Boolean.TRUE.equals(image.cover()),
                visibility(image.visibility()));
    }

    private static ImageVisibility visibility(String name) {
        if (name == null) {
            return null;
        }
        return Arrays.stream(ImageVisibility.values()).filter(v -> v.name().equals(name)).findFirst()
                .orElseThrow(() -> new DomainValidationException("visibility", "Visibility must be FEATURED, NORMAL or HIDDEN"));
    }
}
