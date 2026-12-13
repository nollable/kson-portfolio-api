package nu.kson.portfolio.domain.stats;

/**
 * Who sent a request, as the web adapter saw it. Lives only for the request: the IP is hashed
 * and the User-Agent is reduced to a {@link ClientInfo} before anything is stored.
 *
 * @param referrer already reduced by {@link Referrer}, or null
 * @param campaign already checked by {@link Campaign}, or null
 * @param location never null, {@link Location#UNKNOWN} without Cloudflare's headers
 * @param admin    true when the request carries the Cloudflare Access login, i.e. it is the site owner
 * @param session  the tab session, already checked by {@link SessionId}, or null
 */
public record ClientRequest(String ip, String userAgent, String referrer, String campaign, Location location,
                            boolean admin, String session) {

    public ClientRequest {
        location = location == null ? Location.UNKNOWN : location;
    }

    /** Without a session. */
    public ClientRequest(String ip, String userAgent, String referrer, String campaign, Location location,
                         boolean admin) {
        this(ip, userAgent, referrer, campaign, location, admin, null);
    }

    /** Without a referrer, as for clicks. */
    public ClientRequest(String ip, String userAgent) {
        this(ip, userAgent, null);
    }

    public ClientRequest(String ip, String userAgent, String referrer) {
        this(ip, userAgent, referrer, null, Location.UNKNOWN, false);
    }
}
