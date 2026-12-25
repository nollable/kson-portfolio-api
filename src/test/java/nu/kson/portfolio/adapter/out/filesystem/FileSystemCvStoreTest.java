package nu.kson.portfolio.adapter.out.filesystem;

import nu.kson.portfolio.domain.Language;
import nu.kson.portfolio.domain.cv.Cv;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

class FileSystemCvStoreTest {

    private static final Instant AT = Instant.parse("2026-12-12T20:00:00Z");

    @TempDir
    Path dir;

    @Test
    void savesLoadsAndDeletes() throws Exception {
        FileSystemCvStore store = new FileSystemCvStore(dir.resolve("cv"));
        assertThat(store.load(Language.SV)).isEmpty();
        assertThat(store.updatedAt(Language.SV)).isEmpty();

        byte[] pdf = "%PDF-1.7 first".getBytes(StandardCharsets.US_ASCII);
        store.save(Language.SV, new Cv(pdf, AT));
        store.save(Language.SV, new Cv("%PDF-1.7 second".getBytes(StandardCharsets.US_ASCII), AT.plusSeconds(60)));

        assertThat(new String(store.load(Language.SV).orElseThrow().content(), StandardCharsets.US_ASCII)).isEqualTo("%PDF-1.7 second");
        assertThat(store.updatedAt(Language.SV)).contains(AT.plusSeconds(60));
        try (var files = Files.list(dir.resolve("cv"))) {
            assertThat(files).hasSize(1); // only cv.pdf, no temporary files
        }

        store.delete(Language.SV);
        store.delete(Language.SV);
        assertThat(store.load(Language.SV)).isEmpty();
    }

    @Test
    void theLanguagesAreSeparateFiles() {
        FileSystemCvStore store = new FileSystemCvStore(dir);
        store.save(Language.EN, new Cv("%PDF-1.7 en".getBytes(StandardCharsets.US_ASCII), AT));
        assertThat(store.load(Language.SV)).isEmpty();
        assertThat(dir.resolve("cv-en.pdf")).exists();
        store.delete(Language.EN);
        assertThat(store.updatedAt(Language.EN)).isEmpty();
    }
}
