package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.application.motorcycle.MotorcycleVersionConflictException;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleWriter;
import nu.kson.portfolio.application.project.SlugAlreadyExistsException;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.motorcycle.GarageSpot;
import nu.kson.portfolio.domain.motorcycle.Motorcycle;
import nu.kson.portfolio.domain.motorcycle.MotorcycleDetails;
import nu.kson.portfolio.domain.project.Slug;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

import javax.sql.DataSource;
import java.sql.Timestamp;
import java.sql.Types;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/** Writes the table motorcycle. {@link MotorcycleJdbcAdapter} reads it, {@code specs} included. */
@Component
public class MotorcycleWriterJdbcAdapter implements MotorcycleWriter {

    private static final JsonMapper JSON = JsonMapper.builder().build();

    /** The unique index from Flyway V21. */
    private static final String ONE_PER_SPOT = "motorcycle_one_per_garage_spot";

    /** The foreign key from Flyway V26. */
    private static final String RECORDING_EXISTS = "motorcycle_engine_recording_exists";

    private final JdbcClient jdbc;

    public MotorcycleWriterJdbcAdapter(DataSource dataSource) {
        this.jdbc = JdbcClient.create(dataSource);
    }

    /** The service has already looked for the slug, but of two at the same time only the database can stop the second. */
    @Override
    @Transactional
    public void insert(Motorcycle motorcycle) {
        try {
            withDetails("""
                    insert into motorcycle (id, slug, name, model_year, summary, summary_en, description, description_en,
                        status, hidden, acquired_year, sold_year, garage_spot, engine_sound, engine_recording_id, fuse_box, specs,
                        fallback_shape, sort_order, created_at, updated_at)
                    values (:id, :slug, :name, :modelYear, :summary, :summaryEn, :description, :descriptionEn,
                        :status, :hidden, :acquiredYear, :soldYear, :garageSpot, :engineSound, :engineRecordingId, :fuseBox,
                        cast(:specs as jsonb), :fallbackShape, :sortOrder, :createdAt, :updatedAt)""", motorcycle)
                    .param("slug", motorcycle.slug().value())
                    .param("sortOrder", motorcycle.details().sortOrder())
                    .param("createdAt", Timestamp.from(motorcycle.createdAt()))
                    .update();
        } catch (DuplicateKeyException e) {
            requireFreeSpot(e, motorcycle);
            throw new SlugAlreadyExistsException(motorcycle.slug());
        } catch (DataIntegrityViolationException e) {
            requireRecording(e);
            throw e;
        }
    }

    @Override
    @Transactional
    public void update(Motorcycle motorcycle) {
        int updated;
        try {
            updated = withDetails("""
                    update motorcycle set name = :name, model_year = :modelYear, summary = :summary, summary_en = :summaryEn,
                        description = :description, description_en = :descriptionEn, status = :status, hidden = :hidden,
                        acquired_year = :acquiredYear, sold_year = :soldYear, garage_spot = :garageSpot,
                        engine_sound = :engineSound, engine_recording_id = :engineRecordingId, fuse_box = :fuseBox,
                        specs = cast(:specs as jsonb), fallback_shape = :fallbackShape, updated_at = :updatedAt,
                        version = version + 1
                    where id = :id and version = :version""", motorcycle)
                    .param("version", motorcycle.version())
                    .update();
        } catch (DuplicateKeyException e) {
            requireFreeSpot(e, motorcycle);
            throw e;
        } catch (DataIntegrityViolationException e) {
            requireRecording(e);
            throw e;
        }
        if (updated == 0) {
            throw new MotorcycleVersionConflictException(motorcycle.slug(), motorcycle.version(), null);
        }
    }

    /** The lock keeps out a picture that is being added at the same time, so that no file is forgotten. */
    @Override
    @Transactional
    public List<String> delete(Slug slug) {
        Optional<UUID> id = jdbc.sql("select id from motorcycle where slug = :slug for update")
                .param("slug", slug.value()).query(UUID.class).optional();
        if (id.isEmpty()) {
            return List.of();
        }
        List<String> urls = jdbc.sql("""
                        select image_url from motorcycle_image where motorcycle_id = :id
                        union select image_url from motorcycle_sprite where motorcycle_id = :id""")
                .param("id", id.get()).query(String.class).list();
        jdbc.sql("delete from motorcycle where id = :id").param("id", id.get()).update();
        return urls;
    }

    /** One statement for all of them. A motorcycle that was deleted in the meantime undoes the whole change. */
    @Override
    @Transactional
    public void saveOrder(List<Slug> slugs) {
        int updated = jdbc.sql("""
                        update motorcycle m set sort_order = o.position - 1
                        from unnest(cast(:slugs as text[])) with ordinality as o(slug, position)
                        where m.slug = o.slug""")
                .param("slugs", slugs.stream().map(Slug::value).toArray(String[]::new))
                .update();
        if (updated != slugs.size()) {
            throw new DomainValidationException("slugs", "The motorcycles have changed. Load the list again");
        }
    }

    /**
     * Everyone who moves steps off the floor first, since the index is checked for every row: two motorcycles could not
     * trade places otherwise. A motorcycle that was sold or deleted in the meantime undoes the whole change.
     */
    @Override
    @Transactional
    public void saveSpots(Map<GarageSpot, Slug> spots, Instant at) {
        withFloor("""
                update motorcycle m set garage_spot = null, updated_at = :at,
                    version = version + case when m.slug = any(cast(:slugs as text[])) then 0 else 1 end
                where m.garage_spot is not null and not exists (
                    select 1 from unnest(cast(:spots as text[]), cast(:slugs as text[])) as f(spot, slug)
                    where f.slug = m.slug and f.spot = m.garage_spot)""", spots)
                .param("at", Timestamp.from(at)).update();
        withFloor("""
                update motorcycle m set garage_spot = f.spot, updated_at = :at, version = version + 1
                from unnest(cast(:spots as text[]), cast(:slugs as text[])) as f(spot, slug)
                where m.slug = f.slug and m.garage_spot is null and m.status <> 'SOLD'""", spots)
                .param("at", Timestamp.from(at)).update();
        long standing = jdbc.sql("select count(*) from motorcycle where garage_spot is not null").query(Long.class).single();
        if (standing != spots.size()) {
            throw new DomainValidationException("spots", "The motorcycles have changed. Load the list again");
        }
    }

    private JdbcClient.StatementSpec withFloor(String sql, Map<GarageSpot, Slug> spots) {
        List<Map.Entry<GarageSpot, Slug>> floor = List.copyOf(spots.entrySet());
        return jdbc.sql(sql)
                .param("spots", floor.stream().map(e -> e.getKey().name()).toArray(String[]::new))
                .param("slugs", floor.stream().map(e -> e.getValue().value()).toArray(String[]::new));
    }

    /** Names the field when it was the place on the floor that was taken, and not something else that must be unique. */
    private static void requireFreeSpot(DuplicateKeyException e, Motorcycle motorcycle) {
        if (e.getMostSpecificCause().getMessage().contains(ONE_PER_SPOT)) {
            throw new DomainValidationException("garageSpot",
                    "Another motorcycle already stands on " + motorcycle.details().garageSpot());
        }
    }

    /** Names the field when the recording was deleted while the form was open. */
    private static void requireRecording(DataIntegrityViolationException e) {
        if (e.getMostSpecificCause().getMessage().contains(RECORDING_EXISTS)) {
            throw new DomainValidationException("engineRecordingId", "The engine sound no longer exists. Choose another one");
        }
    }

    private JdbcClient.StatementSpec withDetails(String sql, Motorcycle motorcycle) {
        MotorcycleDetails d = motorcycle.details();
        return jdbc.sql(sql)
                .param("id", motorcycle.id())
                .param("name", d.name())
                .param("modelYear", d.modelYear(), Types.INTEGER)
                .param("summary", d.summary())
                .param("summaryEn", d.summaryEn())
                .param("description", d.description())
                .param("descriptionEn", d.descriptionEn())
                .param("status", d.status().name())
                .param("hidden", d.hidden())
                .param("acquiredYear", d.acquiredYear(), Types.INTEGER)
                .param("soldYear", d.soldYear(), Types.INTEGER)
                .param("garageSpot", d.garageSpot() == null ? null : d.garageSpot().name(), Types.VARCHAR)
                .param("engineSound", d.engineSound().name())
                .param("engineRecordingId", d.engineRecordingId(), Types.OTHER)
                .param("fuseBox", d.fuseBox())
                .param("specs", JSON.writeValueAsString(d.specs()))
                .param("fallbackShape", d.fallbackShape().name())
                .param("updatedAt", Timestamp.from(motorcycle.updatedAt()));
    }
}
