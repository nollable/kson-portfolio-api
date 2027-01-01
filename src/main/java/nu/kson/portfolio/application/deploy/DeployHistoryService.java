package nu.kson.portfolio.application.deploy;

import nu.kson.portfolio.application.deploy.port.in.GetDeployCalendarUseCase;
import nu.kson.portfolio.application.deploy.port.in.GetDeployHistoryUseCase;
import nu.kson.portfolio.application.deploy.port.out.DeployReadException;
import nu.kson.portfolio.application.deploy.port.out.DeployReader;
import nu.kson.portfolio.application.deploy.port.out.DeployStore;
import nu.kson.portfolio.domain.deploy.Deploy;
import nu.kson.portfolio.domain.deploy.DeployDay;
import nu.kson.portfolio.domain.deploy.DeployDetails;
import nu.kson.portfolio.domain.deploy.DeployHistory;
import nu.kson.portfolio.domain.deploy.DeployOutcome;
import nu.kson.portfolio.domain.deploy.DeployRun;

import java.lang.System.Logger.Level;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.HashSet;
import java.util.function.Consumer;
import java.util.concurrent.locks.ReentrantLock;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Keeps the finished deploys in the store and answers from there, so that they are shown also when the source is down.
 * The source is asked at most once per {@code cacheTtl} however many visitors there are (the unauthenticated GitHub API
 * allows 60 requests an hour).
 *
 * <ul>
 *   <li>The first time, {@value #DAYS} days are read page by page and each page is saved at once. Newest first, so
 *       what is saved has no holes, and a later sync goes on from the oldest one.</li>
 *   <li>After that only the new runs are read. They are saved together, again so that there are no holes.</li>
 *   <li>The jobs are only read for the latest {@value #TIMED} runs of each repository, and for a failed one that is
 *       shown. Older ones are kept without times, to save requests.</li>
 *   <li>A failed read is cached too, so an outage does not lead to one request per visitor.</li>
 *   <li>{@link DeployReadException} is the expected failure and is logged at WARNING;
 *       any other exception is a bug and is logged at ERROR. Neither reaches the caller.</li>
 * </ul>
 */
public class DeployHistoryService implements GetDeployHistoryUseCase, GetDeployCalendarUseCase {

    static final int DAYS = 140;
    static final int TIMED = 20;
    /** New runs are read from this long before the newest saved one: a run that started earlier may finish later. */
    static final Duration OVERLAP = Duration.ofDays(1);
    /** GitHub never answers a search by date with more runs than this. */
    static final int SEARCH_LIMIT = 1000;

    private final DeployReader reader;
    private final DeployStore store;
    private final Clock clock;
    private final Duration cacheTtl;
    private final int count;
    private final ZoneId zone;
    private final System.Logger log;

    private final ReentrantLock lock = new ReentrantLock();
    private volatile DeployHistory cached;
    private volatile Instant cachedAt;
    private Instant lastSuccess;                                       // guarded by lock
    private final Map<String, List<DeployRun>> running = new HashMap<>(); // guarded by lock
    private final Set<String> complete = new HashSet<>();              // guarded by lock, all days have been read
    private final Map<Long, Instant> lookedUp = new HashMap<>();       // guarded by lock, runs whose jobs have been read

    public DeployHistoryService(DeployReader reader, DeployStore store, Clock clock, Duration cacheTtl, int count,
                                ZoneId zone) {
        this(reader, store, clock, cacheTtl, count, zone, System.getLogger(DeployHistoryService.class.getName()));
    }

    DeployHistoryService(DeployReader reader, DeployStore store, Clock clock, Duration cacheTtl, int count, ZoneId zone,
                         System.Logger log) {
        this.reader = reader;
        this.store = store;
        this.clock = clock;
        this.cacheTtl = cacheTtl;
        this.count = count;
        this.zone = zone;
        this.log = log;
    }

    @Override
    public DeployHistory getDeployHistory() {
        DeployHistory current = cached;
        if (current != null && clock.instant().isBefore(cachedAt.plus(cacheTtl))) {
            return current;
        }
        if (!lock.tryLock()) {
            // Someone else is reading, which takes a while the first time. Nobody has to wait for it.
            return current != null ? current : saved();
        }
        try {
            Instant now = clock.instant();
            if (cached == null || !now.isBefore(cachedAt.plus(cacheTtl))) {
                cached = fetch(now);
                cachedAt = now;
            }
            return cached;
        } finally {
            lock.unlock();
        }
    }

    @Override
    public List<DeployDay> calendar() {
        getDeployHistory(); // reads what is new, if it is time
        LocalDate today = LocalDate.ofInstant(clock.instant(), zone);
        LocalDate first = today.minusDays(DAYS - 1L);
        Map<LocalDate, Long> counts = Map.of();
        if (reader.enabled()) {
            try {
                counts = store.startedSince(reader.repos(), first.atStartOfDay(zone).toInstant()).stream()
                        .collect(Collectors.groupingBy(at -> LocalDate.ofInstant(at, zone), Collectors.counting()));
            } catch (RuntimeException e) {
                log.log(Level.ERROR, "Unexpected error while reading the saved deploys", e);
            }
        }
        List<DeployDay> days = new ArrayList<>(DAYS);
        for (LocalDate day = first; !day.isAfter(today); day = day.plusDays(1)) {
            days.add(new DeployDay(day, counts.getOrDefault(day, 0L).intValue()));
        }
        return days;
    }

    /** What is saved, without asking the source. */
    private DeployHistory saved() {
        Instant now = clock.instant();
        try {
            List<Deploy> deploys = store.latest(reader.repos(), count).stream().map(DeployRun::deploy).toList();
            return deploys.isEmpty() ? DeployHistory.unavailable(now) : DeployHistory.of(deploys, now);
        } catch (RuntimeException e) {
            log.log(Level.ERROR, "Unexpected error while reading the saved deploys", e);
            return DeployHistory.unavailable(now);
        }
    }

    private DeployHistory fetch(Instant now) {
        if (!reader.enabled()) {
            return DeployHistory.unavailable(now);
        }
        boolean failed = false;
        for (String repo : reader.repos()) {
            try {
                sync(repo, now);
            } catch (DeployReadException e) {
                log.log(Level.WARNING, "Could not read deploys of {0}: {1}", repo, e.getMessage());
                failed = true;
            } catch (RuntimeException e) {
                log.log(Level.ERROR, "Unexpected error while reading deploys of " + repo, e);
                failed = true;
            }
        }
        List<Deploy> deploys;
        try {
            deploys = merged();
        } catch (RuntimeException e) {
            log.log(Level.ERROR, "Unexpected error while reading the saved deploys", e);
            return cached != null && cached.available() ? cached.asStale() : DeployHistory.unavailable(now);
        }
        if (!failed) {
            lastSuccess = now;
            return DeployHistory.of(deploys, now);
        }
        if (deploys.isEmpty() && lastSuccess == null) {
            return DeployHistory.unavailable(now);
        }
        return new DeployHistory(deploys, lastSuccess != null ? lastSuccess : now, true, true);
    }

    /** The running ones from the last read, and the saved ones. */
    private List<Deploy> merged() {
        List<DeployRun> ongoing = reader.repos().stream()
                .flatMap(repo -> running.getOrDefault(repo, List.of()).stream()).toList();
        Set<Long> ids = ongoing.stream().map(DeployRun::id).collect(Collectors.toSet());
        return Stream.concat(ongoing.stream(),
                        store.latest(reader.repos(), count).stream().filter(run -> !ids.contains(run.id())))
                .map(DeployRun::deploy)
                .sorted(Comparator.comparing(Deploy::startedAt).reversed())
                .limit(count)
                .toList();
    }

    private void sync(String repo, Instant now) {
        Instant cutoff = now.minus(Duration.ofDays(DAYS));
        var newest = store.newestStart(repo);
        List<DeployRun> ongoing = new ArrayList<>();
        if (newest.isEmpty()) {
            walk(repo, cutoff, null, ongoing, store::save);
            running.put(repo, ongoing);
            readDetails(repo);
            return;
        }
        Instant from = newest.get().minus(OVERLAP);
        List<DeployRun> fresh = new ArrayList<>();
        walk(repo, from.isBefore(cutoff) ? cutoff : from, null, ongoing, fresh::addAll);
        running.put(repo, ongoing);
        store.save(fresh);
        readDetails(repo);
        Instant oldest = store.oldestStart(repo).orElse(cutoff);
        if (!complete.contains(repo) && oldest.isAfter(cutoff)) {
            walk(repo, cutoff, oldest, new ArrayList<>(), store::save);
        }
    }

    /** Reads page by page. Marks the repository as complete when a read back to the cutoff got to the end. */
    private void walk(String repo, Instant from, Instant to, List<DeployRun> ongoing, Consumer<List<DeployRun>> finished) {
        int read = 0;
        boolean more = true;
        for (int page = 1; more && read < SEARCH_LIMIT; page++) {
            DeployReader.Page result = reader.readRuns(repo, from, to, page);
            read += result.runs().size();
            more = result.more();
            result.runs().stream().filter(DeployHistoryService::isRunning).forEach(ongoing::add);
            finished.accept(result.runs().stream().filter(run -> !isRunning(run)).toList());
        }
        boolean wholePeriod = !from.isAfter(clock.instant().minus(Duration.ofDays(DAYS)));
        if (wholePeriod && read < SEARCH_LIMIT) {
            complete.add(repo);
        }
    }

    private static boolean isRunning(DeployRun run) {
        return run.deploy().outcome() == DeployOutcome.RUNNING;
    }

    /** A failure here does not make the history stale. It is tried again at the next sync. */
    private void readDetails(String repo) {
        List<DeployRun> latest = store.latest(List.of(repo), count);
        for (int i = 0; i < latest.size(); i++) {
            DeployRun run = latest.get(i);
            Deploy deploy = run.deploy();
            boolean timed = i < TIMED && deploy.tests() == null && deploy.build() == null
                    && deploy.outcome() != DeployOutcome.CANCELLED;
            boolean unexplained = deploy.outcome() == DeployOutcome.FAILED && deploy.failedStep() == null;
            if (!(timed || unexplained) || deploy.startedAt().equals(lookedUp.get(run.id()))) {
                continue;
            }
            try {
                DeployDetails details = reader.readDetails(repo, run.id());
                store.saveDetails(run.id(), i < TIMED ? details : new DeployDetails(details.failedStep(), null, null));
                lookedUp.put(run.id(), deploy.startedAt());
            } catch (DeployReadException e) {
                log.log(Level.WARNING, "Could not read the jobs of a deploy of {0}: {1}", repo, e.getMessage());
                return;
            }
        }
    }
}
