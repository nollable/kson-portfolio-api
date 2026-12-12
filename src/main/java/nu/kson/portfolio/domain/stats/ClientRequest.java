package nu.kson.portfolio.domain.stats;

/**
 * Who sent a request, as the web adapter saw it. Lives only for the request: the IP is hashed
 * and the User-Agent is reduced to a {@link ClientInfo} before anything is stored.
 */
public record ClientRequest(String ip, String userAgent) {
}
