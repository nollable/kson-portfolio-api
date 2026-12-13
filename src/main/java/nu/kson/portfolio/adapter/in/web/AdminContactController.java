package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.contact.port.in.ContactInboxUseCase;
import nu.kson.portfolio.domain.DomainValidationException;
import org.springframework.http.CacheControl;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Behind Cloudflare Access in production, like everything under /api/admin. */
@Tag(name = "Admin: Contact", description = "The inbox for the contact form.")
@RestController
@RequestMapping("/api/admin/contact-messages")
public class AdminContactController {

    private final ContactInboxUseCase inbox;

    public AdminContactController(ContactInboxUseCase inbox) {
        this.inbox = inbox;
    }

    @Operation(summary = "All messages, newest first")
    @GetMapping
    public ResponseEntity<List<ContactMessageResponse>> list() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(inbox.list().stream().map(ContactMessageResponse::from).toList());
    }

    @Operation(summary = "Mark a message read or unread")
    @ApiResponse(responseCode = "204", description = "Saved")
    @ApiResponse(responseCode = "404", description = "No such message", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PutMapping("/{id}/read")
    public ResponseEntity<Void> markRead(@PathVariable("id") long id, @RequestBody ContactReadRequest body) {
        if (body.read() == null) {
            throw new DomainValidationException("read", "read is required");
        }
        inbox.markRead(id, body.read());
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Delete a message for good")
    @ApiResponse(responseCode = "204", description = "Deleted")
    @ApiResponse(responseCode = "404", description = "No such message", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable("id") long id) {
        inbox.delete(id);
        return ResponseEntity.noContent().build();
    }
}
