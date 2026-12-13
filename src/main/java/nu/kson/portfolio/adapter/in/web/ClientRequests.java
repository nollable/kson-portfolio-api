package nu.kson.portfolio.adapter.in.web;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import nu.kson.portfolio.domain.stats.Campaign;
import nu.kson.portfolio.domain.stats.ClientRequest;
import nu.kson.portfolio.domain.stats.Location;
import nu.kson.portfolio.domain.stats.Referrer;
import nu.kson.portfolio.domain.stats.SessionId;
import org.springframework.http.HttpHeaders;

/**
 * Reads who sent the request. Behind Cloudflare Tunnel the real client IP is in CF-Connecting-IP;
 * Cloudflare sets it itself, and the app is only reachable through the tunnel. Without the header
 * (local dev) the socket address is used. The location comes from Cloudflare's headers too: country
 * always, region and city when "Add visitor location headers" is on in Cloudflare.
 */
final class ClientRequests {

    static final String CF_CONNECTING_IP = "CF-Connecting-IP";
    static final String CF_COUNTRY = "CF-IPCountry";
    static final String CF_REGION = "cf-region";
    static final String CF_CITY = "cf-ipcity";
    /** Set by Cloudflare Access when the owner logs in to /admin. Only its presence is read, never its value. */
    static final String CF_ACCESS_COOKIE = "CF_Authorization";

    private ClientRequests() {
    }

    static ClientRequest from(HttpServletRequest request) {
        return from(request, null, null);
    }

    static ClientRequest from(HttpServletRequest request, String referrer) {
        return from(request, referrer, null);
    }

    /**
     * @param referrer document.referrer as the browser sent it. The Referer header itself is useless here:
     *                 it is our own page, since the visit is registered by a fetch from the page.
     * @param campaign the r in kson.nu/?r=volvo, checked by {@link Campaign}
     */
    static ClientRequest from(HttpServletRequest request, String referrer, String campaign) {
        return from(request, referrer, campaign, null);
    }

    /** @param session the tab session from the browser, checked by {@link SessionId}; invalid means none */
    static ClientRequest from(HttpServletRequest request, String referrer, String campaign, String session) {
        String ip = request.getHeader(CF_CONNECTING_IP);
        if (ip == null || ip.isBlank()) {
            ip = request.getRemoteAddr();
        }
        Location location = Location.of(request.getHeader(CF_COUNTRY), request.getHeader(CF_REGION),
                request.getHeader(CF_CITY));
        return new ClientRequest(ip == null ? "" : ip.trim(), request.getHeader(HttpHeaders.USER_AGENT),
                Referrer.sourceOf(referrer, request.getServerName()), Campaign.of(campaign), location,
                hasAccessCookie(request), SessionId.of(session));
    }

    private static boolean hasAccessCookie(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return false;
        }
        for (Cookie cookie : cookies) {
            if (CF_ACCESS_COOKIE.equals(cookie.getName())) {
                return true;
            }
        }
        return false;
    }
}
