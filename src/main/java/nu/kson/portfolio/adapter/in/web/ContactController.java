package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import nu.kson.portfolio.application.contact.port.in.ContactSubmission;
import nu.kson.portfolio.application.contact.port.in.SendContactMessageUseCase;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Contact", description = "The contact form.")
@RestController
@RequestMapping("/api/contact")
public class ContactController {

    private final SendContactMessageUseCase contact;

    public ContactController(SendContactMessageUseCase contact) {
        this.contact = contact;
    }

    @Operation(summary = "Send a message: it is stored in the admin inbox and mailed to the site owner")
    @ApiResponse(responseCode = "204", description = "Received")
    @ApiResponse(responseCode = "400", description = "A field is invalid (see field), or the captcha check failed", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "429", description = "Too many messages from this IP; see Retry-After", content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PostMapping
    public ResponseEntity<Void> send(@RequestBody ContactRequest body, HttpServletRequest request) {
        contact.send(new ContactSubmission(body.name(), body.email(), body.subject(), body.message(), body.company(),
                body.website(), body.turnstileToken(), ClientRequests.from(request).ip()));
        return ResponseEntity.noContent().build();
    }
}
