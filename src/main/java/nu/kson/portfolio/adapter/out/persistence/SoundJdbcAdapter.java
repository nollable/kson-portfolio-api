package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.application.motorcycle.port.out.SoundStore;
import nu.kson.portfolio.domain.motorcycle.SoundCategory;
import nu.kson.portfolio.domain.motorcycle.SoundClip;
import nu.kson.portfolio.domain.motorcycle.SoundPlacement;
import nu.kson.portfolio.domain.motorcycle.EngineRev;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import javax.sql.DataSource;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.sql.Types;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** The table sound_clip from Flyway V26 and V27. */
@Component
public class SoundJdbcAdapter implements SoundStore {

    /** Named so that they can be read next to the columns of a motorcycle. Needs the table alias r. */
    static final String COLUMNS = """
            r.id as recording_id, r.name as recording_name, r.category, r.placement, r.audio_url, r.start_s, r.loop_start, r.loop_end, r.volume,
            r.rev_url, r.rev_start, r.rev_end, r.credit, r.source_url, r.version as recording_version\s""";

    private static final String SELECT = "select " + COLUMNS + "from sound_clip r ";

    private final JdbcClient jdbc;

    public SoundJdbcAdapter(DataSource dataSource) {
        this.jdbc = JdbcClient.create(dataSource);
    }

    @Override
    public List<SoundClip> findAll() {
        return jdbc.sql(SELECT + "order by lower(r.name), r.created_at, r.id").query((rs, n) -> recording(rs)).list();
    }

    @Override
    public Optional<SoundClip> findById(UUID id) {
        return jdbc.sql(SELECT + "where r.id = :id").param("id", id).query((rs, n) -> recording(rs)).optional();
    }

    @Override
    @Transactional
    public void add(SoundClip recording, Instant at) {
        withValues("""
                insert into sound_clip (id, name, category, placement, audio_url, start_s, loop_start, loop_end, volume, rev_url, rev_start,
                                              rev_end, credit, source_url, version, created_at, updated_at)
                values (:id, :name, :category, :placement, :audioUrl, :start, :loopStart, :loopEnd, :volume, :revUrl, :revStart, :revEnd, :credit,
                        :sourceUrl, :version, :at, :at)""", recording, at).update();
    }

    @Override
    @Transactional
    public boolean update(SoundClip recording, Instant at) {
        return withValues("""
                update sound_clip set name = :name, category = :category, placement = :placement, audio_url = :audioUrl, start_s = :start, loop_start = :loopStart,
                    loop_end = :loopEnd, volume = :volume, rev_url = :revUrl, rev_start = :revStart, rev_end = :revEnd,
                    credit = :credit, source_url = :sourceUrl, version = version + 1, updated_at = :at
                where id = :id and version = :version""", recording, at).update() > 0;
    }

    @Override
    @Transactional
    public void delete(UUID id) {
        jdbc.sql("delete from sound_clip where id = :id").param("id", id).update();
    }

    /** Null when the row has no recording. */
    static SoundClip recording(ResultSet rs) throws SQLException {
        UUID id = rs.getObject("recording_id", UUID.class);
        if (id == null) {
            return null;
        }
        String placement = rs.getString("placement");
        String revUrl = rs.getString("rev_url");
        EngineRev rev = revUrl == null ? null : new EngineRev(revUrl, rs.getDouble("rev_start"), rs.getDouble("rev_end"));
        return new SoundClip(id, rs.getString("recording_name"), SoundCategory.valueOf(rs.getString("category")),
                placement == null ? null : SoundPlacement.valueOf(placement), rs.getString("audio_url"), rs.getDouble("start_s"),
                rs.getDouble("loop_start"), rs.getDouble("loop_end"), rs.getDouble("volume"), rev, rs.getString("credit"),
                rs.getString("source_url"), rs.getLong("recording_version"));
    }

    private JdbcClient.StatementSpec withValues(String sql, SoundClip r, Instant at) {
        EngineRev rev = r.rev();
        return jdbc.sql(sql).param("id", r.id()).param("name", r.name())
                .param("category", r.category().name())
                .param("placement", r.placement() == null ? null : r.placement().name(), Types.VARCHAR)
                .param("audioUrl", r.audioUrl())
                .param("start", r.start()).param("loopStart", r.loopStart()).param("loopEnd", r.loopEnd())
                .param("volume", r.volume())
                .param("revUrl", rev == null ? null : rev.audioUrl(), Types.VARCHAR)
                .param("revStart", rev == null ? null : rev.start(), Types.DOUBLE)
                .param("revEnd", rev == null ? null : rev.end(), Types.DOUBLE)
                .param("credit", r.credit()).param("sourceUrl", r.sourceUrl()).param("version", r.version())
                .param("at", Timestamp.from(at));
    }
}
