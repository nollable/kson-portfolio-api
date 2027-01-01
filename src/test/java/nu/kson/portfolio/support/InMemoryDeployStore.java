package nu.kson.portfolio.support;

import nu.kson.portfolio.application.deploy.port.out.DeployStore;
import nu.kson.portfolio.domain.deploy.DeployDetails;
import nu.kson.portfolio.domain.deploy.DeployRun;

import java.time.Instant;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Stream;

public class InMemoryDeployStore implements DeployStore {

    public final Map<Long, DeployRun> runs = new LinkedHashMap<>();

    @Override
    public void save(List<DeployRun> saved) {
        saved.forEach(run -> runs.merge(run.id(), run, (old, fresh) ->
                old.deploy().startedAt().equals(fresh.deploy().startedAt())
                        && old.deploy().outcome() == fresh.deploy().outcome() ? old : fresh));
    }

    private Stream<Instant> starts(String repo) {
        return runs.values().stream().filter(r -> r.deploy().repo().equals(repo)).map(r -> r.deploy().startedAt());
    }

    @Override
    public Optional<Instant> newestStart(String repo) {
        return starts(repo).max(Instant::compareTo);
    }

    @Override
    public Optional<Instant> oldestStart(String repo) {
        return starts(repo).min(Instant::compareTo);
    }

    @Override
    public List<DeployRun> latest(List<String> repos, int count) {
        return runs.values().stream().filter(r -> repos.contains(r.deploy().repo()))
                .sorted(Comparator.comparing((DeployRun r) -> r.deploy().startedAt()).reversed())
                .limit(count).toList();
    }

    @Override
    public void saveDetails(long runId, DeployDetails details) {
        runs.computeIfPresent(runId, (id, run) -> new DeployRun(id, run.deploy().withDetails(details)));
    }

    @Override
    public List<Instant> startedSince(List<String> repos, Instant from) {
        return runs.values().stream().filter(r -> repos.contains(r.deploy().repo()))
                .map(r -> r.deploy().startedAt()).filter(at -> !at.isBefore(from)).toList();
    }
}
