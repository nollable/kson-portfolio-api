package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleGalleryStore;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleSpriteStore;
import nu.kson.portfolio.domain.motorcycle.Lamp;
import nu.kson.portfolio.domain.motorcycle.MotorcycleImage;
import nu.kson.portfolio.domain.motorcycle.Sprite;
import nu.kson.portfolio.domain.motorcycle.Wheels;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import javax.sql.DataSource;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Writes {@code motorcycle_image} and {@code motorcycle_sprite} from Flyway V19 and V21. MotorcycleJdbcAdapter reads them. */
@Component
public class MotorcycleMediaJdbcAdapter implements MotorcycleGalleryStore, MotorcycleSpriteStore {

    private final JdbcClient jdbc;

    public MotorcycleMediaJdbcAdapter(DataSource dataSource) {
        this.jdbc = JdbcClient.create(dataSource);
    }

    @Override
    @Transactional
    public void add(UUID motorcycleId, MotorcycleImage image, Instant at) {
        jdbc.sql("""
                        insert into motorcycle_image (id, motorcycle_id, image_url, width, height, alt, alt_en, cover,
                                                      visibility, sort_order, created_at)
                        values (:id, :motorcycleId, :url, :width, :height, :alt, :altEn, :cover, :visibility,
                                (select coalesce(max(sort_order) + 1, 0) from motorcycle_image
                                 where motorcycle_id = :motorcycleId), :at)""")
                .param("id", image.id()).param("motorcycleId", motorcycleId).param("url", image.imageUrl())
                .param("width", image.width()).param("height", image.height())
                .param("alt", image.alt()).param("altEn", image.altEn()).param("cover", image.cover())
                .param("visibility", image.visibility().name())
                .param("at", Timestamp.from(at)).update();
    }

    /** The old cover is cleared first, since the unique index never allows two, not even within a transaction. */
    @Override
    @Transactional
    public void update(UUID motorcycleId, List<MotorcycleImage> images) {
        jdbc.sql("update motorcycle_image set cover = false where motorcycle_id = :motorcycleId and cover")
                .param("motorcycleId", motorcycleId).update();
        for (int i = 0; i < images.size(); i++) {
            MotorcycleImage image = images.get(i);
            jdbc.sql("""
                            update motorcycle_image set alt = :alt, alt_en = :altEn, cover = :cover, visibility = :visibility,
                                                        sort_order = :sortOrder
                            where id = :id and motorcycle_id = :motorcycleId""")
                    .param("alt", image.alt()).param("altEn", image.altEn()).param("cover", image.cover())
                    .param("visibility", image.visibility().name())
                    .param("sortOrder", i).param("id", image.id()).param("motorcycleId", motorcycleId).update();
        }
    }

    @Override
    @Transactional
    public boolean replaceFile(UUID motorcycleId, MotorcycleImage image) {
        return jdbc.sql("""
                        update motorcycle_image set image_url = :url, width = :width, height = :height
                        where id = :id and motorcycle_id = :motorcycleId""")
                .param("url", image.imageUrl()).param("width", image.width()).param("height", image.height())
                .param("id", image.id()).param("motorcycleId", motorcycleId).update() > 0;
    }

    /** The database removes it from the log. */
    @Override
    @Transactional
    public void delete(UUID motorcycleId, UUID imageId) {
        jdbc.sql("delete from motorcycle_image where id = :id and motorcycle_id = :motorcycleId")
                .param("id", imageId).param("motorcycleId", motorcycleId).update();
    }

    @Override
    @Transactional
    public void addCurrent(UUID id, UUID motorcycleId, Sprite sprite, Instant at) {
        clearCurrent(motorcycleId);
        withWheels(withLamp(jdbc.sql("""
                insert into motorcycle_sprite (id, motorcycle_id, image_url, lamp_x, lamp_y, lamp_w, lamp_h,
                                               rear_x, rear_y, front_x, front_y, wheel_r, is_current, created_at)
                values (:id, :motorcycleId, :url, :x, :y, :w, :h, :rearX, :rearY, :frontX, :frontY, :radius, true, :at)"""),
                sprite.lamp()), sprite.wheels())
                .param("id", id).param("motorcycleId", motorcycleId).param("url", sprite.imageUrl())
                .param("at", Timestamp.from(at)).update();
    }

    @Override
    @Transactional
    public boolean updateLamp(UUID motorcycleId, Lamp lamp) {
        return withLamp(jdbc.sql("""
                update motorcycle_sprite set lamp_x = :x, lamp_y = :y, lamp_w = :w, lamp_h = :h
                where motorcycle_id = :motorcycleId and is_current"""), lamp)
                .param("motorcycleId", motorcycleId).update() > 0;
    }

    @Override
    @Transactional
    public boolean updateWheels(UUID motorcycleId, Wheels wheels) {
        return withWheels(jdbc.sql("""
                update motorcycle_sprite set rear_x = :rearX, rear_y = :rearY, front_x = :frontX, front_y = :frontY,
                                             wheel_r = :radius
                where motorcycle_id = :motorcycleId and is_current"""), wheels)
                .param("motorcycleId", motorcycleId).update() > 0;
    }

    @Override
    @Transactional
    public void clearCurrent(UUID motorcycleId) {
        jdbc.sql("update motorcycle_sprite set is_current = false where motorcycle_id = :motorcycleId and is_current")
                .param("motorcycleId", motorcycleId).update();
    }

    private static JdbcClient.StatementSpec withWheels(JdbcClient.StatementSpec spec, Wheels wheels) {
        return spec
                .param("rearX", wheels == null ? null : wheels.rearX()).param("rearY", wheels == null ? null : wheels.rearY())
                .param("frontX", wheels == null ? null : wheels.frontX()).param("frontY", wheels == null ? null : wheels.frontY())
                .param("radius", wheels == null ? null : wheels.radius());
    }

    private static JdbcClient.StatementSpec withLamp(JdbcClient.StatementSpec spec, Lamp lamp) {
        return spec.param("x", lamp == null ? null : lamp.x()).param("y", lamp == null ? null : lamp.y())
                .param("w", lamp == null ? null : lamp.w()).param("h", lamp == null ? null : lamp.h());
    }
}
