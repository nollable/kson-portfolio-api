package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.application.site.port.out.SiteStore;
import nu.kson.portfolio.domain.site.SiteSettings;
import nu.kson.portfolio.domain.site.SiteVersion;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.cfg.EnumFeature;
import tools.jackson.databind.json.JsonMapper;

import javax.sql.DataSource;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

/**
 * Tables {@code site_draft} and {@code site_version} from Flyway V16 to V18. The names in the domain records are the names
 * in the stored JSON, so renaming a record component needs a migration of the documents.
 */
@Component
public class SiteJdbcAdapter implements SiteStore {

    /** Reads leniently: a choice that no longer exists becomes the standard one instead of an error. */
    private static final JsonMapper JSON = JsonMapper.builder()
            .enable(EnumFeature.READ_UNKNOWN_ENUM_VALUES_AS_NULL)
            .build();

    private final JdbcClient jdbc;

    public SiteJdbcAdapter(DataSource dataSource) {
        this.jdbc = JdbcClient.create(dataSource);
    }

    @Override
    public StoredDraft draft() {
        return jdbc.sql("select content, version, updated_at from site_draft")
                .query((rs, row) -> {
                    String content = rs.getString("content");
                    Timestamp updatedAt = rs.getTimestamp("updated_at");
                    return new StoredDraft(content == null ? null : read(content), rs.getLong("version"),
                            updatedAt == null ? null : updatedAt.toInstant());
                })
                .single();
    }

    @Override
    public boolean saveDraft(SiteSettings settings, long expectedVersion, Instant at) {
        return replaceDraft(JSON.writeValueAsString(settings), expectedVersion, at);
    }

    @Override
    public boolean restoreDraft(SiteSettings settings, String name, long expectedVersion, Instant at) {
        return jdbc.sql("""
                        update site_draft set content = cast(:content as jsonb), name = :name, version = version + 1,
                        updated_at = :at where version = :version""")
                .param("content", JSON.writeValueAsString(settings)).param("name", name)
                .param("at", Timestamp.from(at)).param("version", expectedVersion).update() == 1;
    }

    @Override
    public boolean clearDraft(long expectedVersion, Instant at) {
        return jdbc.sql("""
                        update site_draft set content = null, name = null, version = version + 1, updated_at = :at
                        where version = :version""")
                .param("at", Timestamp.from(at)).param("version", expectedVersion).update() == 1;
    }

    /** The lock keeps the draft unchanged between the two statements. */
    @Override
    @Transactional
    public boolean publishDraft(long expectedVersion, String comment, Instant at) {
        int added = jdbc.sql("""
                        insert into site_version (content, published_at, name, comment)
                        select content, :at, name, :comment from site_draft
                        where version = :version and content is not null for update""")
                .param("at", Timestamp.from(at)).param("comment", comment).param("version", expectedVersion).update();
        if (added == 0) {
            return false;
        }
        return clearDraft(expectedVersion, at);
    }

    @Override
    public Optional<SiteSettings> latestPublished() {
        return jdbc.sql("select content from site_version order by id desc limit 1")
                .query(String.class).optional().map(SiteJdbcAdapter::read);
    }

    @Override
    public Optional<SiteSettings> published(long versionId) {
        return jdbc.sql("select content from site_version where id = :id").param("id", versionId)
                .query(String.class).optional().map(SiteJdbcAdapter::read);
    }

    @Override
    public List<SiteVersion> versions() {
        return jdbc.sql("select id, published_at, name, comment from site_version order by id desc")
                .query((rs, row) -> new SiteVersion(rs.getLong("id"), rs.getTimestamp("published_at").toInstant(),
                        rs.getString("name"), rs.getString("comment")))
                .list();
    }

    @Override
    public boolean describeVersion(long versionId, String name, String comment) {
        return jdbc.sql("update site_version set name = :name, comment = :comment where id = :id")
                .param("name", name).param("comment", comment).param("id", versionId).update() == 1;
    }

    /** New versions only get higher ids, so the newest one can never be removed by this. */
    @Override
    public boolean deleteVersion(long versionId) {
        return jdbc.sql("delete from site_version where id = :id and id < (select max(id) from site_version)")
                .param("id", versionId).update() == 1;
    }

    private boolean replaceDraft(String content, long expectedVersion, Instant at) {
        return jdbc.sql("""
                        update site_draft set content = cast(:content as jsonb), version = version + 1, updated_at = :at
                        where version = :version""")
                .param("content", content).param("at", Timestamp.from(at)).param("version", expectedVersion).update() == 1;
    }

    private static SiteSettings read(String content) {
        return JSON.readValue(content, SiteSettings.class);
    }
}
