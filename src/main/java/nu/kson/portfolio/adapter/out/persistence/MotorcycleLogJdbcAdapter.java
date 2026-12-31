package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleLogStore;
import nu.kson.portfolio.domain.motorcycle.LogEntry;
import nu.kson.portfolio.domain.motorcycle.LogImage;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import javax.sql.DataSource;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.UUID;

/**
 * Writes {@code motorcycle_log_entry} and {@code motorcycle_log_image} from Flyway V19 and V29. MotorcycleJdbcAdapter reads them.
 */
@Component
public class MotorcycleLogJdbcAdapter implements MotorcycleLogStore {

    private final JdbcClient jdbc;

    public MotorcycleLogJdbcAdapter(DataSource dataSource) {
        this.jdbc = JdbcClient.create(dataSource);
    }

    @Override
    @Transactional
    public void add(UUID motorcycleId, LogEntry entry, Instant at) {
        withEntry(jdbc.sql("""
                insert into motorcycle_log_entry (id, motorcycle_id, entry_date, category, title, title_en, body, body_en,
                                                  version, created_at, updated_at)
                values (:id, :motorcycleId, :date, :category, :title, :titleEn, :body, :bodyEn, :version, :at, :at)"""),
                motorcycleId, entry, at).update();
        addImages(entry);
    }

    @Override
    @Transactional
    public boolean update(UUID motorcycleId, LogEntry entry, Instant at) {
        int rows = withEntry(jdbc.sql("""
                update motorcycle_log_entry set entry_date = :date, category = :category, title = :title,
                    title_en = :titleEn, body = :body, body_en = :bodyEn, version = version + 1, updated_at = :at
                where id = :id and motorcycle_id = :motorcycleId and version = :version"""),
                motorcycleId, entry, at).update();
        if (rows == 0) {
            return false;
        }
        jdbc.sql("delete from motorcycle_log_image where entry_id = :id").param("id", entry.id()).update();
        addImages(entry);
        return true;
    }

    @Override
    @Transactional
    public boolean delete(UUID motorcycleId, UUID entryId) {
        return jdbc.sql("delete from motorcycle_log_entry where id = :id and motorcycle_id = :motorcycleId")
                .param("id", entryId).param("motorcycleId", motorcycleId).update() > 0;
    }

    private void addImages(LogEntry entry) {
        for (int i = 0; i < entry.images().size(); i++) {
            LogImage image = entry.images().get(i);
            jdbc.sql("""
                            insert into motorcycle_log_image (entry_id, image_id, role, thumbnail, caption, caption_en,
                                                              sort_order)
                            values (:entryId, :imageId, :role, :thumbnail, :caption, :captionEn, :sortOrder)""")
                    .param("entryId", entry.id()).param("imageId", image.image().id())
                    .param("role", image.role().name()).param("thumbnail", image.thumbnail())
                    .param("caption", image.caption()).param("captionEn", image.captionEn()).param("sortOrder", i).update();
        }
    }

    private static JdbcClient.StatementSpec withEntry(JdbcClient.StatementSpec spec, UUID motorcycleId, LogEntry entry,
                                                      Instant at) {
        return spec.param("id", entry.id()).param("motorcycleId", motorcycleId).param("date", entry.date())
                .param("category", entry.category().name()).param("title", entry.title())
                .param("titleEn", entry.titleEn()).param("body", entry.body()).param("bodyEn", entry.bodyEn())
                .param("version", entry.version()).param("at", Timestamp.from(at));
    }
}
