package nu.kson.portfolio.adapter.out.filesystem;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class FileSystemImageStoreTest {

    @TempDir
    Path imagesDir;

    @Test
    void writesTheFileToTheProjectsFolder() throws IOException {
        new FileSystemImageStore(imagesDir).save("abc.png", new byte[]{1, 2, 3});

        assertThat(Files.readAllBytes(imagesDir.resolve("projects/abc.png"))).containsExactly(1, 2, 3);
        try (var files = Files.list(imagesDir.resolve("projects"))) {
            assertThat(files).hasSize(1); // the temporary file is gone
        }
    }

    @Test
    void refusesANameWithAPath() {
        FileSystemImageStore store = new FileSystemImageStore(imagesDir);

        assertThatThrownBy(() -> store.save("../evil.png", new byte[]{1}))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> store.save("sub/evil.png", new byte[]{1}))
                .isInstanceOf(IllegalArgumentException.class);
        assertThat(imagesDir.resolve("evil.png")).doesNotExist();
    }
}
