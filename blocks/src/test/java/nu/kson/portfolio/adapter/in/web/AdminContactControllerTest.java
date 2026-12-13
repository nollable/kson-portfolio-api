package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.contact.ContactMessageNotFoundException;
import nu.kson.portfolio.application.contact.port.in.ContactInboxUseCase;
import nu.kson.portfolio.domain.contact.ContactMessage;
import nu.kson.portfolio.domain.contact.ReceivedContactMessage;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Given test for T41. */
class AdminContactControllerTest {

    private static final Instant RECEIVED = Instant.parse("2026-12-13T10:00:00Z");

    /** Knows ids 7 and 8; id 404 does not exist. */
    private static final class FakeInbox implements ContactInboxUseCase {
        final List<String> calls = new ArrayList<>();

        @Override
        public List<ReceivedContactMessage> list() {
            return List.of(
                    new ReceivedContactMessage(8, new ContactMessage("Bo", "bo@example.com", "Nyast", "Text", null), RECEIVED.plusSeconds(60), null),
                    new ReceivedContactMessage(7, new ContactMessage("Anna", "anna@example.com", "Hej", "Rad 1\nRad 2", "Acme"), RECEIVED, RECEIVED.plusSeconds(120)));
        }

        @Override
        public void markRead(long id, boolean read) {
            if (id == 404) {
                throw new ContactMessageNotFoundException(id);
            }
            calls.add("markRead " + id + " " + read);
        }

        @Override
        public void delete(long id) {
            if (id == 404) {
                throw new ContactMessageNotFoundException(id);
            }
            calls.add("delete " + id);
        }
    }

    private final FakeInbox inbox = new FakeInbox();
    private final MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new AdminContactController(inbox))
            .setControllerAdvice(new ApiExceptionHandler())
            .build();

    @Test
    void getListsTheMessagesInTheGivenOrderWithEveryField() throws Exception {
        mockMvc.perform(get("/api/admin/contact-messages"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(8))
                .andExpect(jsonPath("$[0].subject").value("Nyast"))
                .andExpect(jsonPath("$[0].read").value(false))
                .andExpect(jsonPath("$[0].receivedAt").value("2026-12-13T10:01:00Z"))
                .andExpect(jsonPath("$[1].id").value(7))
                .andExpect(jsonPath("$[1].name").value("Anna"))
                .andExpect(jsonPath("$[1].email").value("anna@example.com"))
                .andExpect(jsonPath("$[1].message").value("Rad 1\nRad 2"))
                .andExpect(jsonPath("$[1].company").value("Acme"))
                .andExpect(jsonPath("$[1].read").value(true));
    }

    @Test
    void getIsNeverCached() throws Exception {
        mockMvc.perform(get("/api/admin/contact-messages"))
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("no-store")));
    }

    @Test
    void markingAsReadGives204() throws Exception {
        mockMvc.perform(put("/api/admin/contact-messages/7/read").contentType(MediaType.APPLICATION_JSON).content("{\"read\":true}"))
                .andExpect(status().isNoContent());
        assertThat(inbox.calls).containsExactly("markRead 7 true");
    }

    @Test
    void markingAsUnreadGives204() throws Exception {
        mockMvc.perform(put("/api/admin/contact-messages/7/read").contentType(MediaType.APPLICATION_JSON).content("{\"read\":false}"))
                .andExpect(status().isNoContent());
        assertThat(inbox.calls).containsExactly("markRead 7 false");
    }

    @Test
    void aMissingReadGives400WithTheField() throws Exception {
        mockMvc.perform(put("/api/admin/contact-messages/7/read").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("read"));
        assertThat(inbox.calls).isEmpty();
    }

    @Test
    void markingAnUnknownMessageGives404() throws Exception {
        mockMvc.perform(put("/api/admin/contact-messages/404/read").contentType(MediaType.APPLICATION_JSON).content("{\"read\":true}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.title").value("Not found"));
    }

    @Test
    void deletingGives204() throws Exception {
        mockMvc.perform(delete("/api/admin/contact-messages/7"))
                .andExpect(status().isNoContent());
        assertThat(inbox.calls).containsExactly("delete 7");
    }

    @Test
    void deletingAnUnknownMessageGives404() throws Exception {
        mockMvc.perform(delete("/api/admin/contact-messages/404"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.title").value("Not found"));
    }
}
