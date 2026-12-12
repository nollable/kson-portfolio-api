package nu.kson.portfolio.adapter.in.web;

import jakarta.servlet.http.HttpServletRequest;
import nu.kson.portfolio.domain.stats.ClientRequest;
import nu.kson.portfolio.domain.stats.Referrer;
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
        return from(request, null);
    }

    /**
     * @param referrer document.referrer as the browser sent it. The Referer header itself is useless here:
     *                 it is our own page, since the visit is registered by a fetch from the page.
     */
    static ClientRequest from(HttpServletRequest request, String referrer) {
        String ip = request.getHeader(CF_CONNECTING_IP);
        if (ip == null || ip.isBlank()) {
            ip = request.getRemoteAddr();
        }
        return new ClientRequest(ip == null ? "" : ip.trim(), request.getHeader(HttpHeaders.USER_AGENT),
                Referrer.sourceOf(referrer, request.getServerName()));
    }
}
