package nu.kson.portfolio.adapter.out.filesystem;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class FileSystemImageStoreFolderTest {

    @TempDir
    Path imagesDir;

    @Test
    void writesToTheGivenFolder() {
        new FileSystemImageStore(imagesDir, "motorcycles").save("abc.webp", new byte[]{1, 2, 3});

        assertThat(imagesDir.resolve("motorcycles/abc.webp")).hasBinaryContent(new byte[]{1, 2, 3});
        assertThat(imagesDir.resolve("projects")).doesNotExist();
    }

    @Test
    void refusesAFolderWithAPath() {
        for (String folder : new String[]{"../evil", "sub/evil", "..", ""}) {
            assertThatThrownBy(() -> new FileSystemImageStore(imagesDir, folder)).isInstanceOf(IllegalArgumentException.class);
        }
    }

    @Test
    void deletesOnlyTheGivenFile() {
        FileSystemImageStore store = new FileSystemImageStore(imagesDir, "motorcycles");
        store.save("abc.webp", new byte[]{1});
        store.save("def.webp", new byte[]{2});

        store.delete("abc.webp");

        assertThat(imagesDir.resolve("motorcycles/abc.webp")).doesNotExist();
        assertThat(imagesDir.resolve("motorcycles/def.webp")).exists();
    }

    @Test
    void deletingAFileThatIsGoneIsNotAnError() {
        assertThatCode(() -> new FileSystemImageStore(imagesDir, "motorcycles").delete("abc.webp")).doesNotThrowAnyException();
    }

    @Test
    void refusesToDeleteOutsideTheFolder() {
        new FileSystemImageStore(imagesDir).save("abc.webp", new byte[]{1});
        FileSystemImageStore store = new FileSystemImageStore(imagesDir, "motorcycles");

        assertThatThrownBy(() -> store.delete("../projects/abc.webp")).isInstanceOf(IllegalArgumentException.class);
        assertThat(imagesDir.resolve("projects/abc.webp")).exists();
    }
}
