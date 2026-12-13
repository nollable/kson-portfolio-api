package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.visitor.port.in.VisitorCountUseCase;
import nu.kson.portfolio.domain.stats.ClientRequest;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class VisitorControllerTest {

    /** Starts at 41, counts every POST and remembers who sent the last one. */
    private static final class FakeVisitors implements VisitorCountUseCase {
        long total = 41;
        ClientRequest last;

        @Override
        public long registerVisit(ClientRequest request) {
            last = request;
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

    @Test
    void theIpComesFromCloudflareAndTheUserAgentIsPassedOn() throws Exception {
        mockMvc.perform(post("/api/visitors")
                .header("CF-Connecting-IP", " 203.0.113.7 ")
                .header("User-Agent", "Firefox/146.0")
                .with(r -> { r.setRemoteAddr("172.18.0.5"); return r; }));
        assertThat(visitors.last).isEqualTo(new ClientRequest("203.0.113.7", "Firefox/146.0"));
    }

    @Test
    void withoutTheCloudflareHeaderTheSocketAddressIsUsed() throws Exception {
        mockMvc.perform(post("/api/visitors").with(r -> { r.setRemoteAddr("127.0.0.1"); return r; }));
        assertThat(visitors.last.ip()).isEqualTo("127.0.0.1");
        assertThat(visitors.last.userAgent()).isNull();
    }

    @Test
    void theReferrerIsReducedToAHost() throws Exception {
        mockMvc.perform(post("/api/visitors").param("ref", "https://www.linkedin.com/in/someone/?trk=x"));
        assertThat(visitors.last.referrer()).isEqualTo("linkedin.com");
    }

    @Test
    void aVisitFromOurOwnSiteHasNoReferrer() throws Exception {
        mockMvc.perform(post("/api/visitors").param("ref", "http://localhost/projects/kson-rental"));
        assertThat(visitors.last.referrer()).isNull();
    }

    @Test
    void theCampaignIsCheckedAndLowerCased() throws Exception {
        mockMvc.perform(post("/api/visitors").param("c", "Volvo"));
        assertThat(visitors.last.campaign()).isEqualTo("volvo");
        mockMvc.perform(post("/api/visitors").param("c", "<script>"));
        assertThat(visitors.last.campaign()).isNull();
    }

    @Test
    void theSessionIsCheckedAndAnInvalidOneIsDropped() throws Exception {
        mockMvc.perform(post("/api/visitors").param("s", "0F8E2C1A-7B3D-4E5F-9A6B-1C2D3E4F5A6B"));
        assertThat(visitors.last.session()).isEqualTo("0f8e2c1a-7b3d-4e5f-9a6b-1c2d3e4f5a6b");
        mockMvc.perform(post("/api/visitors").param("s", "<script>"));
        assertThat(visitors.last.session()).isNull();
    }

    @Test
    void anEncodedCityIsDecoded() throws Exception {
        mockMvc.perform(post("/api/visitors").header("CF-IPCountry", "SE").header("cf-ipcity", "G%C3%B6teborg"));
        assertThat(visitors.last.location().city()).isEqualTo("Göteborg");
    }
}
