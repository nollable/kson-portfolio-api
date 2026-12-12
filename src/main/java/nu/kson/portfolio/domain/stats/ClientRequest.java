package nu.kson.portfolio.domain.stats;

/**
 * Who sent a request, as the web adapter saw it. referrer is already reduced by {@link Referrer}, or null. Lives only for the request: the IP is hashed
 * and the User-Agent is reduced to a {@link ClientInfo} before anything is stored.
 */
public record ClientRequest(String ip, String userAgent, String referrer) {

    /** Without a referrer, as for clicks. */
    public ClientRequest(String ip, String userAgent) {
        this(ip, userAgent, null);
    }
}
