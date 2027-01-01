package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleReader;
import nu.kson.portfolio.domain.motorcycle.EngineSound;
import nu.kson.portfolio.domain.motorcycle.FallbackShape;
import nu.kson.portfolio.domain.motorcycle.GarageMotorcycle;
import nu.kson.portfolio.domain.motorcycle.GarageSpot;
import nu.kson.portfolio.domain.motorcycle.ImageVisibility;
import nu.kson.portfolio.domain.motorcycle.Lamp;
import nu.kson.portfolio.domain.motorcycle.LatestLogEntry;
import nu.kson.portfolio.domain.motorcycle.LogCategory;
import nu.kson.portfolio.domain.motorcycle.LogEntry;
import nu.kson.portfolio.domain.motorcycle.LogImage;
import nu.kson.portfolio.domain.motorcycle.LogImageRole;
import nu.kson.portfolio.domain.motorcycle.Motorcycle;
import nu.kson.portfolio.domain.motorcycle.MotorcycleDetails;
import nu.kson.portfolio.domain.motorcycle.MotorcycleImage;
import nu.kson.portfolio.domain.motorcycle.MotorcycleProfile;
import nu.kson.portfolio.domain.motorcycle.MotorcycleStatus;
import nu.kson.portfolio.domain.motorcycle.SpecRow;
import nu.kson.portfolio.domain.motorcycle.Sprite;
import nu.kson.portfolio.domain.motorcycle.Wheels;
import nu.kson.portfolio.domain.project.Slug;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

import javax.sql.DataSource;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * The motorcycle tables from Flyway V19, V21, V26 and V27. {@code specs} is stored as JSON with the names in {@link SpecRow}, so
 * renaming a component there needs a migration of the documents.
 */
@Component
public class MotorcycleJdbcAdapter implements MotorcycleReader {

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private static final String SELECT = """
            select m.*, s.image_url as sprite_url, s.lamp_x, s.lamp_y, s.lamp_w, s.lamp_h,
                s.rear_x, s.rear_y, s.front_x, s.front_y, s.wheel_r,
            """ + SoundJdbcAdapter.COLUMNS + """
            from motorcycle m left join motorcycle_sprite s on s.motorcycle_id = m.id and s.is_current
            left join sound_clip r on r.id = m.engine_recording_id\s""";

    private final JdbcClient jdbc;

    public MotorcycleJdbcAdapter(DataSource dataSource) {
        this.jdbc = JdbcClient.create(dataSource);
    }

    @Override
    public List<GarageMotorcycle> findAll() {
        return jdbc.sql(SELECT).query((rs, n) -> garageMotorcycle(rs)).list();
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<MotorcycleProfile> findBySlug(Slug slug) {
        return jdbc.sql(SELECT + "where m.slug = :slug").param("slug", slug.value())
                .query((rs, n) -> garageMotorcycle(rs)).optional()
                .map(g -> new MotorcycleProfile(g, images(g.motorcycle().id()), log(g.motorcycle().id())));
    }

    @Override
    public List<LatestLogEntry> latestLogEntries(Collection<UUID> motorcycleIds, int limit) {
        if (motorcycleIds.isEmpty()) {
            return List.of();
        }
        return jdbc.sql("""
                        select e.id, e.entry_date, e.title, e.title_en, m.slug, m.name
                        from motorcycle_log_entry e join motorcycle m on m.id = e.motorcycle_id
                        where m.id in (:ids)
                        order by e.entry_date desc, e.created_at desc, e.id limit :limit""")
                .param("ids", motorcycleIds).param("limit", limit)
                .query((rs, n) -> new LatestLogEntry(rs.getObject("id", UUID.class),
                        rs.getObject("entry_date", LocalDate.class), rs.getString("title"), rs.getString("title_en"),
                        Slug.of(rs.getString("slug")), rs.getString("name")))
                .list();
    }

    private List<MotorcycleImage> images(UUID motorcycleId) {
        return jdbc.sql("select * from motorcycle_image where motorcycle_id = :id order by sort_order, created_at, id")
                .param("id", motorcycleId)
                .query((rs, n) -> image(rs)).list();
    }

    private List<LogEntry> log(UUID motorcycleId) {
        Map<UUID, List<LogImage>> images = logImages(motorcycleId);
        return jdbc.sql("""
                        select * from motorcycle_log_entry where motorcycle_id = :id
                        order by entry_date desc, created_at desc, id""")
                .param("id", motorcycleId)
                .query((rs, n) -> {
                    UUID id = rs.getObject("id", UUID.class);
                    return new LogEntry(id, rs.getObject("entry_date", LocalDate.class),
                            LogCategory.valueOf(rs.getString("category")), rs.getString("title"), rs.getString("title_en"),
                            rs.getString("body"), rs.getString("body_en"), images.getOrDefault(id, List.of()),
                            rs.getLong("version"));
                })
                .list();
    }

    /** By log entry. One query for the whole log. */
    private Map<UUID, List<LogImage>> logImages(UUID motorcycleId) {
        Map<UUID, List<LogImage>> byEntry = new HashMap<>();
        jdbc.sql("""
                        select l.entry_id, l.role, l.thumbnail, l.caption, l.caption_en, i.*
                        from motorcycle_log_image l
                        join motorcycle_log_entry e on e.id = l.entry_id
                        join motorcycle_image i on i.id = l.image_id
                        where e.motorcycle_id = :id
                        order by l.sort_order, i.id""")
                .param("id", motorcycleId)
                .query(rs -> {
                    byEntry.computeIfAbsent(rs.getObject("entry_id", UUID.class), id -> new ArrayList<>())
                            .add(new LogImage(image(rs), LogImageRole.valueOf(rs.getString("role")),
                                    rs.getBoolean("thumbnail"), rs.getString("caption"), rs.getString("caption_en")));
                });
        return byEntry;
    }

    private static MotorcycleImage image(ResultSet rs) throws SQLException {
        return new MotorcycleImage(rs.getObject("id", UUID.class), rs.getString("image_url"), rs.getInt("width"),
                rs.getInt("height"), rs.getString("alt"), rs.getString("alt_en"), rs.getBoolean("cover"),
                ImageVisibility.valueOf(rs.getString("visibility")));
    }

    private static GarageMotorcycle garageMotorcycle(ResultSet rs) throws SQLException {
        String spot = rs.getString("garage_spot");
        MotorcycleDetails details = new MotorcycleDetails(rs.getString("name"), integer(rs, "model_year"),
                rs.getString("summary"), rs.getString("summary_en"), rs.getString("description"),
                rs.getString("description_en"), MotorcycleStatus.valueOf(rs.getString("status")), rs.getBoolean("hidden"),
                integer(rs, "acquired_year"), integer(rs, "sold_year"), spot == null ? null : GarageSpot.valueOf(spot),
                EngineSound.valueOf(rs.getString("engine_sound")), rs.getObject("engine_recording_id", UUID.class),
                rs.getBoolean("fuse_box"),
                List.of(JSON.readValue(rs.getString("specs"), SpecRow[].class)),
                FallbackShape.valueOf(rs.getString("fallback_shape")), rs.getInt("sort_order"));
        Motorcycle motorcycle = new Motorcycle(rs.getObject("id", UUID.class), Slug.of(rs.getString("slug")), details,
                rs.getTimestamp("created_at").toInstant(), rs.getTimestamp("updated_at").toInstant(), rs.getLong("version"));
        String spriteUrl = rs.getString("sprite_url");
        return new GarageMotorcycle(motorcycle, spriteUrl == null ? null : new Sprite(spriteUrl,
                Lamp.ofNullable(integer(rs, "lamp_x"), integer(rs, "lamp_y"), integer(rs, "lamp_w"), integer(rs, "lamp_h")),
                Wheels.ofNullable(integer(rs, "rear_x"), integer(rs, "rear_y"), integer(rs, "front_x"), integer(rs, "front_y"),
                        integer(rs, "wheel_r"))), SoundJdbcAdapter.recording(rs));
    }

    private static Integer integer(ResultSet rs, String column) throws SQLException {
        return rs.getObject(column, Integer.class);
    }
}
