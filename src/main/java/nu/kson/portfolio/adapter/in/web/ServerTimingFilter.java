package nu.kson.portfolio.adapter.in.web;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.util.ContentCachingResponseWrapper;

import java.io.IOException;
import java.util.Locale;

/**
 * Adds {@code Server-Timing: app;dur=<ms>} to every /api response: how long Spring Boot worked on the request.
 * The browser can read it, and the footer shows it.
 *
 * <p>The body is held back in a {@link ContentCachingResponseWrapper} until the time is known. Without it
 * the response is often already sent (committed) when the controller returns, and then a header can no longer be added.</p>
 */
@Component
public class ServerTimingFilter extends OncePerRequestFilter {

    static final String HEADER = "Server-Timing";

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().startsWith("/api/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        long start = System.nanoTime();
        ContentCachingResponseWrapper wrapper = new ContentCachingResponseWrapper(response);
        try {
            chain.doFilter(request, wrapper);
        } finally {
            double ms = (System.nanoTime() - start) / 1_000_000.0;
            wrapper.setHeader(HEADER, String.format(Locale.ROOT, "app;dur=%.1f;desc=\"Spring Boot\"", ms));
            wrapper.copyBodyToResponse();
        }
    }
}
