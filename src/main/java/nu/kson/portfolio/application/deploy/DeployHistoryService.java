package nu.kson.portfolio.application.deploy;

import nu.kson.portfolio.application.deploy.port.in.GetDeployHistoryUseCase;
import nu.kson.portfolio.application.deploy.port.out.DeployReadException;
import nu.kson.portfolio.application.deploy.port.out.DeployReader;
import nu.kson.portfolio.domain.deploy.DeployHistory;

import java.lang.System.Logger.Level;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

/**
 * Reads the deploy history with a cache, so that GitHub is asked at most once per {@code cacheTtl}
 * however many visitors there are (the unauthenticated GitHub API allows 60 requests an hour).
 *
 * <ul>
 *   <li>A failed read is cached too, so a GitHub outage does not lead to one request per visitor.</li>
 *   <li>When the source fails, the last successful history is served, marked stale.</li>
 *   <li>{@link DeployReadException} is the expected failure and is logged at WARNING;
 *       any other exception is a bug and is logged at ERROR. Neither reaches the caller.</li>
 * </ul>
 */
public class DeployHistoryService implements GetDeployHistoryUseCase {

    private final DeployReader reader;
    private final Clock clock;
    private final Duration cacheTtl;
    private final System.Logger log;

    private DeployHistory cached;     // guarded by this
    private Instant cachedAt;         // guarded by this
    private DeployHistory lastSuccessful; // guarded by this

    public DeployHistoryService(DeployReader reader, Clock clock, Duration cacheTtl) {
        this(reader, clock, cacheTtl, System.getLogger(DeployHistoryService.class.getName()));
    }

    DeployHistoryService(DeployReader reader, Clock clock, Duration cacheTtl, System.Logger log) {
        this.reader = reader;
        this.clock = clock;
        this.cacheTtl = cacheTtl;
        this.log = log;
    }

    @Override
    public synchronized DeployHistory getDeployHistory() {
        Instant now = clock.instant();
        if (cached != null && now.isBefore(cachedAt.plus(cacheTtl))) {
            return cached;
        }
        cached = fetch(now);
        cachedAt = now;
        return cached;
    }

    private DeployHistory fetch(Instant now) {
        if (!reader.enabled()) {
            return DeployHistory.unavailable(now);
        }
        try {
            DeployHistory result = DeployHistory.of(reader.readLatest(), now);
            lastSuccessful = result;
            return result;
        } catch (DeployReadException e) {
            log.log(Level.WARNING, "Could not read deploys: {0}", e.getMessage());
        } catch (RuntimeException e) {
            log.log(Level.ERROR, "Unexpected error while reading deploys", e);
        }
        return lastSuccessful != null ? lastSuccessful.asStale() : DeployHistory.unavailable(now);
    }
}
