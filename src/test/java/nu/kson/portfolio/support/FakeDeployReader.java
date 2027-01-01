package nu.kson.portfolio.support;

import nu.kson.portfolio.application.deploy.port.out.DeployReadException;
import nu.kson.portfolio.application.deploy.port.out.DeployReader;
import nu.kson.portfolio.domain.deploy.DeployDetails;
import nu.kson.portfolio.domain.deploy.DeployRun;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Like GitHub: the runs of each repository, newest first, filtered on when they were created and cut into pages.
 * A run is created when it started.
 */
public class FakeDeployReader implements DeployReader {

    public boolean enabled = true;
    public boolean failing;
    public boolean failingDetails;
    /** Pages from this number and on fail. */
    public int failFromPage = Integer.MAX_VALUE;
    public int pageSize = 100;
    public final Set<String> failingRepos = new HashSet<>();
    public final List<String> repos = new ArrayList<>(List.of("kson-portfolio-api"));
    public final List<DeployRun> runs = new ArrayList<>();
    public final List<String> reads = new ArrayList<>();
    public final List<Long> detailReads = new ArrayList<>();
    public DeployDetails details = new DeployDetails(null, null, null);
    /** Runs that are on GitHub's pages but are not deploys. */
    public final Set<Long> notDeploys = new HashSet<>();

    @Override
    public boolean enabled() {
        return enabled;
    }

    @Override
    public List<String> repos() {
        return repos;
    }

    @Override
    public Page readRuns(String repo, Instant from, Instant to, int page) {
        reads.add(repo + " " + from + " " + to + " " + page);
        if (failing || failingRepos.contains(repo) || page >= failFromPage) {
            throw new DeployReadException("GitHub is down", null);
        }
        List<DeployRun> matching = runs.stream()
                .filter(r -> r.deploy().repo().equals(repo))
                .filter(r -> !r.deploy().startedAt().isBefore(from) && (to == null || !r.deploy().startedAt().isAfter(to)))
                .sorted(Comparator.comparing((DeployRun r) -> r.deploy().startedAt()).reversed())
                .toList();
        List<DeployRun> onPage = matching.stream().skip((long) (page - 1) * pageSize).limit(pageSize).toList();
        List<DeployRun> deploys = onPage.stream().filter(r -> !notDeploys.contains(r.id())).toList();
        return new Page(deploys, onPage.size() == pageSize, onPage.size());
    }

    @Override
    public DeployDetails readDetails(String repo, long runId) {
        detailReads.add(runId);
        if (failingDetails) {
            throw new DeployReadException("GitHub is down", null);
        }
        return details;
    }
}
