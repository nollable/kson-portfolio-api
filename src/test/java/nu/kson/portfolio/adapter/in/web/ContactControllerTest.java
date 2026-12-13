package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.contact.ContactRateLimitedException;
import nu.kson.portfolio.application.contact.HumanVerificationFailedException;
import nu.kson.portfolio.application.contact.port.in.ContactSubmission;
import nu.kson.portfolio.application.contact.port.in.SendContactMessageUseCase;
import nu.kson.portfolio.domain.DomainValidationException;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ContactControllerTest {

    private static final class FakeContact implements SendContactMessageUseCase {
        ContactSubmission received;
        RuntimeException failure;

        @Override
        public void send(ContactSubmission submission) {
            if (failure != null) {
                throw failure;
            }
            received = submission;
        }
    }

    private static final String BODY = """
            {"name":"Anna","email":"anna@example.com","subject":"Hej","message":"Ett jobb?",
             "company":"Acme","website":"","turnstileToken":"tok"}
            """;

    private final FakeContact contact = new FakeContact();
    private final MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new ContactController(contact))
            .setControllerAdvice(new ApiExceptionHandler())
            .build();

    @Test
    void aMessageGives204AndPassesEveryFieldAndTheClientIp() throws Exception {
        mockMvc.perform(post("/api/contact").contentType(MediaType.APPLICATION_JSON).content(BODY)
                        .header("CF-Connecting-IP", "203.0.113.7"))
                .andExpect(status().isNoContent());
        assertThat(contact.received).isEqualTo(new ContactSubmission("Anna", "anna@example.com", "Hej", "Ett jobb?",
                "Acme", "", "tok", "203.0.113.7"));
    }

    @Test
    void anInvalidFieldGives400WithTheField() throws Exception {
        contact.failure = new DomainValidationException("email", "Email address is not valid");
        mockMvc.perform(post("/api/contact").contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("email"));
    }

    @Test
    void tooManyMessagesGive429WithRetryAfterInSeconds() throws Exception {
        contact.failure = new ContactRateLimitedException(Duration.ofSeconds(90).plusMillis(1));
        mockMvc.perform(post("/api/contact").contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", "91"))
                .andExpect(jsonPath("$.retryAfterSeconds").value(91));
    }

    @Test
    void aFailedCaptchaGives400WithTheTurnstileField() throws Exception {
        contact.failure = new HumanVerificationFailedException();
        mockMvc.perform(post("/api/contact").contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("turnstile"));
    }

    @Test
    void aMissingBodyGives400() throws Exception {
        mockMvc.perform(post("/api/contact").contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isBadRequest());
    }
}
