package nu.kson.portfolio.adapter.in.web;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

import static org.assertj.core.api.Assertions.assertThat;

class ServerTimingFilterTest {

    /** Writes a body and flushes, like a controller does, so the response would normally be committed. */
    private static final HttpServlet SERVLET = new HttpServlet() {
        @Override
        protected void service(HttpServletRequest request, HttpServletResponse response) throws IOException {
            response.setContentType("application/json");
            response.getWriter().write("{\"count\":42}");
            response.flushBuffer();
        }
    };

    private static MockHttpServletResponse run(String uri) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", uri);
        MockHttpServletResponse response = new MockHttpServletResponse();
        new ServerTimingFilter().doFilter(request, response, new MockFilterChain(SERVLET));
        return response;
    }

    @Test
    void addsServerTimingToApiResponses() throws Exception {
        assertThat(run("/api/visitors").getHeader(ServerTimingFilter.HEADER)).matches("app;dur=\\d+\\.\\d;desc=\"Spring Boot\"");
    }

    @Test
    void keepsTheBody() throws Exception {
        assertThat(run("/api/visitors").getContentAsString()).isEqualTo("{\"count\":42}");
    }

    @Test
    void leavesOtherPathsAlone() throws Exception {
        assertThat(run("/actuator/health").getHeader(ServerTimingFilter.HEADER)).isNull();
    }
}
