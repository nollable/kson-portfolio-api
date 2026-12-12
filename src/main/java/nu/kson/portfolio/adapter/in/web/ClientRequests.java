package nu.kson.portfolio.adapter.in.web;

import jakarta.servlet.http.HttpServletRequest;
import nu.kson.portfolio.domain.stats.ClientRequest;
import org.springframework.http.HttpHeaders;

/**
 * Reads who sent the request. Behind Cloudflare Tunnel the real client IP is in CF-Connecting-IP;
 * Cloudflare sets it itself, and the app is only reachable through the tunnel. Without the header
 * (local dev) the socket address is used.
 */
final class ClientRequests {

    static final String CF_CONNECTING_IP = "CF-Connecting-IP";

    private ClientRequests() {
    }

    static ClientRequest from(HttpServletRequest request) {
        String ip = request.getHeader(CF_CONNECTING_IP);
        if (ip == null || ip.isBlank()) {
            ip = request.getRemoteAddr();
        }
        return new ClientRequest(ip == null ? "" : ip.trim(), request.getHeader(HttpHeaders.USER_AGENT));
    }
}
