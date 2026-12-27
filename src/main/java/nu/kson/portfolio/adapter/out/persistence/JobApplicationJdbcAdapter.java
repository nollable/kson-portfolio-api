package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.application.jobs.port.out.JobApplicationStore;
import nu.kson.portfolio.domain.jobs.InterviewDetails;
import nu.kson.portfolio.domain.jobs.InterviewReminder;
import nu.kson.portfolio.domain.jobs.JobApplication;
import nu.kson.portfolio.domain.jobs.JobDetails;
import nu.kson.portfolio.domain.jobs.JobEvent;
import nu.kson.portfolio.domain.jobs.JobInterview;
import nu.kson.portfolio.domain.jobs.JobStatus;
import nu.kson.portfolio.domain.jobs.WorkMode;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import javax.sql.DataSource;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

/** Tables {@code job_application}, {@code job_application_event} and {@code job_interview} from Flyway V14 and V15. */
@Component
public class JobApplicationJdbcAdapter implements JobApplicationStore {

    private static final String SELECT = """
            select a.*, (select string_agg(distinct e.status, ',') from job_application_event e
                         where e.application_id = a.id) as reached,
                   (select min(e.happened_on) from job_application_event e
                         where e.application_id = a.id and e.status in (:replies)) as replied_on
            from job_application a\s""";
    private static final List<String> REPLIES = Arrays.stream(JobStatus.values()).filter(JobStatus::isReply)
            .map(JobStatus::name).toList();
    private static final Duration DAY = Duration.ofDays(1);
    private static final Duration HOUR = Duration.ofHours(1);

    private final JdbcClient jdbc;

    public JobApplicationJdbcAdapter(DataSource dataSource) {
        this.jdbc = JdbcClient.create(dataSource);
    }

    @Override
    public List<JobApplication> list() {
        return jdbc.sql(SELECT + "order by a.applied_on desc, a.id desc").param("replies", REPLIES)
                .query((rs, n) -> application(rs)).list();
    }

    @Override
    public Optional<JobApplication> find(long id) {
        return jdbc.sql(SELECT + "where a.id = :id").param("replies", REPLIES).param("id", id)
                .query((rs, n) -> application(rs)).optional();
    }

    @Override
    @Transactional
    public long insert(JobDetails details, Instant at) {
        long id = withDetails(jdbc.sql("""
                insert into job_application (company, role, url, source, applied_on, location, work_mode, contact_name,
                    contact_email, contact_phone, technologies, salary, cv_version, notes, ad_text, letter, next_step,
                    next_step_on, rating, link_code, status, status_on, created_at, updated_at)
                values (:company, :role, :url, :source, :appliedOn, :location, :workMode, :contactName,
                    :contactEmail, :contactPhone, :technologies, :salary, :cvVersion, :notes, :adText, :letter, :nextStep,
                    :nextStepOn, :rating, :linkCode, 'SENT', :appliedOn, :at, :at)
                returning id"""), details, at).query(Long.class).single();
        insertEvent(id, JobStatus.SENT, details.appliedOn(), null, at);
        return id;
    }

    @Override
    @Transactional
    public void insertAll(List<NewApplication> applications, Instant at) {
        for (NewApplication application : applications) {
            long id = insert(application.details(), at);
            if (application.laterStatus() != null) {
                addEvent(id, application.laterStatus(), application.details().appliedOn(), null, at);
            }
        }
    }

    @Override
    @Transactional
    public boolean update(long id, JobDetails details, Instant at) {
        int rows = withDetails(jdbc.sql("""
                update job_application set company = :company, role = :role, url = :url, source = :source,
                    applied_on = :appliedOn, location = :location, work_mode = :workMode, contact_name = :contactName,
                    contact_email = :contactEmail, contact_phone = :contactPhone, technologies = :technologies,
                    salary = :salary, cv_version = :cvVersion, notes = :notes, ad_text = :adText, letter = :letter, next_step = :nextStep,
                    next_step_on = :nextStepOn, rating = :rating, link_code = :linkCode, updated_at = :at
                where id = :id"""), details, at).param("id", id).update();
        if (rows == 0) {
            return false;
        }
        // The first row is always the SENT from when the application was stored.
        jdbc.sql("""
                        update job_application_event set happened_on = :on
                        where id = (select min(id) from job_application_event where application_id = :id)""")
                .param("on", details.appliedOn()).param("id", id).update();
        refreshStatus(id, at);
        return true;
    }

    @Override
    public boolean delete(long id) {
        return jdbc.sql("delete from job_application where id = :id").param("id", id).update() > 0;
    }

    @Override
    public List<JobEvent> events(long id) {
        // The first SENT comes first even if another status was given an earlier day afterwards.
        return jdbc.sql("""
                        select id, status, happened_on, note from job_application_event e where application_id = :id
                        order by id <> (select min(id) from job_application_event where application_id = :id),
                                 happened_on, id""")
                .param("id", id)
                .query((rs, n) -> new JobEvent(rs.getLong("id"), JobStatus.valueOf(rs.getString("status")),
                        rs.getObject("happened_on", LocalDate.class), rs.getString("note")))
                .list();
    }

    @Override
    @Transactional
    public void addEvent(long id, JobStatus status, LocalDate on, String note, Instant at) {
        insertEvent(id, status, on, note, at);
        refreshStatus(id, at);
    }

    @Override
    @Transactional
    public boolean deleteEvent(long id, long eventId, Instant at) {
        int rows = jdbc.sql("delete from job_application_event where id = :eventId and application_id = :id")
                .param("eventId", eventId).param("id", id).update();
        if (rows > 0) {
            refreshStatus(id, at);
        }
        return rows > 0;
    }

    @Override
    public List<JobInterview> interviews(long id) {
        return jdbc.sql("""
                        select id, starts_at, kind, place, notes from job_interview where application_id = :id
                        order by starts_at, id""")
                .param("id", id)
                .query((rs, n) -> new JobInterview(rs.getLong("id"), new InterviewDetails(
                        rs.getTimestamp("starts_at").toInstant(), rs.getString("kind"), rs.getString("place"),
                        rs.getString("notes"))))
                .list();
    }

    @Override
    public Map<Long, Instant> nextInterviews(Instant now) {
        Map<Long, Instant> next = new HashMap<>();
        jdbc.sql("select application_id, min(starts_at) as next from job_interview where starts_at > :now group by application_id")
                .param("now", Timestamp.from(now))
                .query((rs, n) -> Map.entry(rs.getLong("application_id"), rs.getTimestamp("next").toInstant()))
                .list()
                .forEach(e -> next.put(e.getKey(), e.getValue()));
        return next;
    }

    @Override
    public void addInterview(long id, InterviewDetails interview, Instant at) {
        withInterview(jdbc.sql("""
                insert into job_interview (application_id, starts_at, kind, place, notes, created_at)
                values (:id, :startsAt, :kind, :place, :notes, :at)"""), interview)
                .param("id", id).param("at", Timestamp.from(at)).update();
    }

    @Override
    public boolean updateInterview(long id, long interviewId, InterviewDetails interview) {
        return withInterview(jdbc.sql("""
                update job_interview set kind = :kind, place = :place, notes = :notes, starts_at = :startsAt,
                    reminded_day = reminded_day and starts_at = :startsAt,
                    reminded_hour = reminded_hour and starts_at = :startsAt
                where id = :interviewId and application_id = :id"""), interview)
                .param("interviewId", interviewId).param("id", id).update() > 0;
    }

    @Override
    public boolean deleteInterview(long id, long interviewId) {
        return jdbc.sql("delete from job_interview where id = :interviewId and application_id = :id")
                .param("interviewId", interviewId).param("id", id).update() > 0;
    }

    /** An interview booked less than a day ahead gets no reminder for the day before, only the last one. */
    @Override
    public List<InterviewReminder> dueReminders(Instant now) {
        return jdbc.sql("""
                        select i.id, i.starts_at, i.kind, i.place, a.company, a.role, i.starts_at <= :hour as last_hour
                        from job_interview i join job_application a on a.id = i.application_id
                        where i.starts_at > :now and a.status not in ('REJECTED', 'WITHDRAWN')
                          and ((i.starts_at <= :hour and not i.reminded_hour)
                            or (i.starts_at > :hour and i.starts_at <= :day and not i.reminded_day
                                and i.created_at < i.starts_at - interval '1 day'))
                        order by i.starts_at, i.id""")
                .param("now", Timestamp.from(now))
                .param("hour", Timestamp.from(now.plus(HOUR)))
                .param("day", Timestamp.from(now.plus(DAY)))
                .query((rs, n) -> new InterviewReminder(rs.getLong("id"), rs.getString("company"), rs.getString("role"),
                        rs.getString("kind"), rs.getString("place"), rs.getTimestamp("starts_at").toInstant(),
                        rs.getBoolean("last_hour") ? InterviewReminder.Kind.HOUR_BEFORE : InterviewReminder.Kind.DAY_BEFORE))
                .list();
    }

    @Override
    public void markReminded(InterviewReminder reminder) {
        String column = reminder.reminder() == InterviewReminder.Kind.HOUR_BEFORE ? "reminded_hour" : "reminded_day";
        jdbc.sql("update job_interview set " + column + " = true where id = :id").param("id", reminder.interviewId()).update();
    }

    private void insertEvent(long id, JobStatus status, LocalDate on, String note, Instant at) {
        jdbc.sql("""
                        insert into job_application_event (application_id, status, happened_on, note, created_at)
                        values (:id, :status, :on, :note, :at)""")
                .param("id", id).param("status", status.name()).param("on", on).param("note", note)
                .param("at", Timestamp.from(at)).update();
    }

    private void refreshStatus(long id, Instant at) {
        jdbc.sql("""
                        update job_application a set status = e.status, status_on = e.happened_on, updated_at = :at
                        from (select status, happened_on from job_application_event where application_id = :id
                              order by happened_on desc, id desc limit 1) e
                        where a.id = :id""")
                .param("id", id).param("at", Timestamp.from(at)).update();
    }

    private static JdbcClient.StatementSpec withDetails(JdbcClient.StatementSpec spec, JobDetails d, Instant at) {
        return spec.param("company", d.company()).param("role", d.role()).param("url", d.url())
                .param("source", d.source()).param("appliedOn", d.appliedOn()).param("location", d.location())
                .param("workMode", d.workMode() == null ? null : d.workMode().name())
                .param("contactName", d.contactName()).param("contactEmail", d.contactEmail())
                .param("contactPhone", d.contactPhone())
                .param("technologies", d.technologies().isEmpty() ? null : String.join(",", d.technologies()))
                .param("salary", d.salary()).param("cvVersion", d.cvVersion()).param("notes", d.notes())
                .param("adText", d.adText()).param("letter", d.letter()).param("nextStep", d.nextStep()).param("nextStepOn", d.nextStepOn())
                .param("rating", d.rating()).param("linkCode", d.linkCode()).param("at", Timestamp.from(at));
    }

    private static JdbcClient.StatementSpec withInterview(JdbcClient.StatementSpec spec, InterviewDetails i) {
        return spec.param("startsAt", Timestamp.from(i.startsAt())).param("kind", i.kind()).param("place", i.place())
                .param("notes", i.notes());
    }

    private static JobApplication application(ResultSet rs) throws SQLException {
        String mode = rs.getString("work_mode");
        String technologies = rs.getString("technologies");
        int rating = rs.getInt("rating");
        Integer ratingOrNull = rs.wasNull() ? null : rating;
        JobDetails details = new JobDetails(rs.getString("company"), rs.getString("role"), rs.getString("url"),
                rs.getString("source"), rs.getObject("applied_on", LocalDate.class), rs.getString("location"),
                mode == null ? null : WorkMode.valueOf(mode), rs.getString("contact_name"), rs.getString("contact_email"),
                rs.getString("contact_phone"), technologies == null ? List.of() : Arrays.asList(technologies.split(",")),
                rs.getString("salary"), rs.getString("cv_version"), rs.getString("notes"), rs.getString("ad_text"), rs.getString("letter"),
                rs.getString("next_step"), rs.getObject("next_step_on", LocalDate.class), ratingOrNull,
                rs.getString("link_code"));
        return new JobApplication(rs.getLong("id"), details, JobStatus.valueOf(rs.getString("status")),
                rs.getObject("status_on", LocalDate.class),
                Arrays.stream(rs.getString("reached").split(",")).map(JobStatus::valueOf).collect(Collectors.toSet()),
                rs.getObject("replied_on", LocalDate.class),
                rs.getTimestamp("created_at").toInstant(), rs.getTimestamp("updated_at").toInstant());
    }
}
