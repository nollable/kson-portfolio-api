package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.visitor.port.in.VisitorCountUseCase;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class VisitorControllerTest {

    /** Starts at 41 and counts like the real counter. */
    private static final class FakeVisitors implements VisitorCountUseCase {
        long total = 41;

        @Override
        public long registerVisit() {
            return ++total;
        }

        @Override
        public long currentCount() {
            return total;
        }
    }

    private final FakeVisitors visitors = new FakeVisitors();
    private final MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new VisitorController(visitors)).build();

    @Test
    void getReturnsTheCountWithoutCounting() throws Exception {
        mockMvc.perform(get("/api/visitors"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.count").value(41));
        assertThat(visitors.total).isEqualTo(41);
    }

    @Test
    void postCountsOneVisit() throws Exception {
        mockMvc.perform(post("/api/visitors"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.count").value(42));
        assertThat(visitors.total).isEqualTo(42);
    }

    @Test
    void theCountIsNeverCached() throws Exception {
        mockMvc.perform(get("/api/visitors"))
                .andExpect(header().string("Cache-Control", "no-store"));
    }
}
