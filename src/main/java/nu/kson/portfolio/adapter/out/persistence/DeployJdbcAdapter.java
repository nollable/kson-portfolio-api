package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.application.deploy.port.out.DeployStore;
import nu.kson.portfolio.domain.deploy.Deploy;
import nu.kson.portfolio.domain.deploy.DeployDetails;
import nu.kson.portfolio.domain.deploy.DeployOutcome;
import nu.kson.portfolio.domain.deploy.DeployRun;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import javax.sql.DataSource;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

/** Table {@code deploy_run} from Flyway V31, keyed on GitHub's run id. */
@Component
public class DeployJdbcAdapter implements DeployStore {

    private final JdbcClient jdbc;

    public DeployJdbcAdapter(DataSource dataSource) {
        this.jdbc = JdbcClient.create(dataSource);
    }

    @Override
    @Transactional
    public void save(List<DeployRun> runs) {
        for (DeployRun run : runs) {
            Deploy deploy = run.deploy();
            jdbc.sql("""
                            insert into deploy_run (run_id, repo, sha, message, started_at, duration_s, outcome, failed_step, url,
                                                    tests_s, build_s)
                            values (:id, :repo, :sha, :message, :startedAt, :duration, :outcome, :failedStep, :url, :tests, :build)
                            on conflict (run_id) do update set started_at = excluded.started_at,
                                duration_s = excluded.duration_s, outcome = excluded.outcome,
                                failed_step = excluded.failed_step, tests_s = excluded.tests_s, build_s = excluded.build_s
                            where deploy_run.started_at <> excluded.started_at or deploy_run.outcome <> excluded.outcome""")
                    .param("id", run.id())
                    .param("repo", deploy.repo())
                    .param("sha", deploy.sha())
                    .param("message", deploy.message())
                    .param("startedAt", Timestamp.from(deploy.startedAt()))
                    .param("duration", seconds(deploy.duration()))
                    .param("outcome", deploy.outcome().name())
                    .param("failedStep", deploy.failedStep())
                    .param("url", deploy.url())
                    .param("tests", seconds(deploy.tests()))
                    .param("build", seconds(deploy.build()))
                    .update();
        }
    }

    @Override
    public Optional<Instant> newestStart(String repo) {
        return start("max", repo);
    }

    @Override
    public Optional<Instant> oldestStart(String repo) {
        return start("min", repo);
    }

    private Optional<Instant> start(String aggregate, String repo) {
        return jdbc.sql("select " + aggregate + "(started_at) as at from deploy_run where repo = :repo")
                .param("repo", repo)
                .query((rs, n) -> Optional.ofNullable(rs.getTimestamp("at")).map(Timestamp::toInstant))
                .single();
    }

    @Override
    public List<DeployRun> latest(List<String> repos, int count) {
        if (repos.isEmpty()) {
            return List.of();
        }
        return jdbc.sql("select * from deploy_run where repo in (:repos) order by started_at desc, run_id desc limit :count")
                .param("repos", repos)
                .param("count", count)
                .query(DeployJdbcAdapter::toRun)
                .list();
    }

    @Override
    public void saveDetails(long runId, DeployDetails details) {
        jdbc.sql("""
                        update deploy_run set failed_step = case when outcome = 'FAILED' then :failedStep end,
                            tests_s = :tests, build_s = :build where run_id = :id""")
                .param("id", runId)
                .param("failedStep", details.failedStep())
                .param("tests", seconds(details.tests()))
                .param("build", seconds(details.build()))
                .update();
    }

    @Override
    public List<Instant> startedSince(List<String> repos, Instant from) {
        if (repos.isEmpty()) {
            return List.of();
        }
        return jdbc.sql("select started_at from deploy_run where repo in (:repos) and started_at >= :from")
                .param("repos", repos)
                .param("from", Timestamp.from(from))
                .query((rs, n) -> rs.getTimestamp("started_at").toInstant())
                .list();
    }

    private static Integer seconds(Duration duration) {
        return duration == null ? null : Math.toIntExact(duration.toSeconds());
    }

    private static Duration duration(ResultSet rs, String column) throws SQLException {
        Integer seconds = rs.getObject(column, Integer.class);
        return seconds == null ? null : Duration.ofSeconds(seconds);
    }

    private static DeployRun toRun(ResultSet rs, int row) throws SQLException {
        return new DeployRun(rs.getLong("run_id"), new Deploy(rs.getString("sha"), rs.getString("message"),
                rs.getTimestamp("started_at").toInstant(), duration(rs, "duration_s"),
                DeployOutcome.valueOf(rs.getString("outcome")), rs.getString("failed_step"), rs.getString("url"),
                rs.getString("repo"), duration(rs, "tests_s"), duration(rs, "build_s")));
    }
}
