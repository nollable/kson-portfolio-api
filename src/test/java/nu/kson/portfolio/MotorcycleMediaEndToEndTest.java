package nu.kson.portfolio;

import com.jayway.jsonpath.JsonPath;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleLogStore;
import nu.kson.portfolio.domain.motorcycle.LogCategory;
import nu.kson.portfolio.domain.motorcycle.LogEntry;
import nu.kson.portfolio.support.TestImages;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The gallery, sprite and log in admin, from request to Postgres and the image folder, read back through the public API.
 * Every test is rolled back, so the motorcycles from the migration stay as they were.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class MotorcycleMediaEndToEndTest {

    private static final String BIKE = "/api/admin/motorcycles/ktm-690-smc";
    private static final String OTHER_BIKE = "/api/admin/motorcycles/harley-chopper";
    private static final String PUBLIC = "/api/motorcycles/ktm-690-smc";
    private static final String BUNDLED_SPRITE = "/sprites/mc/ktm-690-smc.png";

    @TempDir
    static Path imagesDir;

    @DynamicPropertySource
    static void images(DynamicPropertyRegistry registry) {
        registry.add("app.images.dir", () -> imagesDir.toString());
    }

    private final MockMvc mockMvc;
    private final JdbcClient jdbc;
    private final MotorcycleLogStore logStore;

    @Autowired
    MotorcycleMediaEndToEndTest(WebApplicationContext context, JdbcClient jdbc, MotorcycleLogStore logStore) {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        this.jdbc = jdbc;
        this.logStore = logStore;
    }

    @BeforeEach
    void emptyFolder() throws IOException {
        for (Path file : files()) {
            Files.delete(file);
        }
    }

    private static List<Path> files() throws IOException {
        Path folder = imagesDir.resolve("motorcycles");
        if (!Files.exists(folder)) {
            return List.of();
        }
        try (Stream<Path> files = Files.list(folder)) {
            return files.toList();
        }
    }

    private static Path file(String imageUrl) {
        return imagesDir.resolve(imageUrl.substring("/api/images/".length()));
    }

    private ResultActions upload(String bike, byte[] content) throws Exception {
        return mockMvc.perform(multipart(bike + "/images").file(new MockMultipartFile("file", "p.webp", "image/webp", content)));
    }

    private String addImage(String bike) throws Exception {
        return read(upload(bike, TestImages.webp("lossy")).andExpect(status().isCreated()), "$.id");
    }

    private ResultActions putSprite(byte[] content, String... lamp) throws Exception {
        MockMultipartHttpServletRequestBuilder request = multipart(HttpMethod.PUT, BIKE + "/sprite")
                .file(new MockMultipartFile("file", "s.png", "image/png", content));
        String[] names = {"lampX", "lampY", "lampW", "lampH"};
        for (int i = 0; i < lamp.length; i++) {
            request.param(names[i], lamp[i]);
        }
        return mockMvc.perform(request);
    }

    private ResultActions putJson(String url, String json) throws Exception {
        return mockMvc.perform(put(url).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private ResultActions addLog(String json) throws Exception {
        return mockMvc.perform(post(BIKE + "/log").contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private static String read(ResultActions result, String path) throws Exception {
        return JsonPath.read(result.andReturn().getResponse().getContentAsString(), path);
    }

    private static String logJson(String title, String images, String version) {
        return """
                {"date":"2025-05-01","category":"ENGINE","title":"%s","titleEn":"New chain","body":"Text","bodyEn":"",
                 "images":[%s],"version":%s}""".formatted(title, images, version);
    }

    private static String use(String imageId, String role) {
        return """
                {"imageId":"%s","role":"%s"}""".formatted(imageId, role);
    }

    private static String texts(String id, String alt, boolean cover) {
        return """
                {"id":"%s","alt":"%s","altEn":"","cover":%s}""".formatted(id, alt, cover);
    }

    // Photos

    @Test
    void anUploadedPhotoIsSavedAndShownLastInTheGallery() throws Exception {
        String first = addImage(BIKE);
        ResultActions second = upload(BIKE, TestImages.webp("lossless")).andExpect(status().isCreated())
                .andExpect(jsonPath("$.width").value(40)).andExpect(jsonPath("$.height").value(30))
                .andExpect(jsonPath("$.alt").value("")).andExpect(jsonPath("$.altEn").value(""))
                .andExpect(jsonPath("$.cover").value(false));

        assertThat(file(read(second, "$.imageUrl"))).hasBinaryContent(TestImages.webp("lossless"));
        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.images[*].id", contains(first, read(second, "$.id"))));
        mockMvc.perform(get(read(second, "$.imageUrl"))).andExpect(status().isOk());
    }

    @Test
    void aPhotoWithGpsCoordinatesIsRefusedAndNeverSaved() throws Exception {
        upload(BIKE, TestImages.webp("gps-exif")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("file"))
                .andExpect(jsonPath("$.detail", containsString("EXIF")));
        upload(BIKE, TestImages.webp("xmp")).andExpect(status().isBadRequest());

        assertThat(files()).isEmpty();
        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.images", empty()));
    }

    @Test
    void aPhotoInAnotherFormatIsRefused() throws Exception {
        upload(BIKE, TestImages.encode(40, 30, "jpg")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("file"));
        assertThat(files()).isEmpty();
    }

    @Test
    void aPhotoOverFiveMegabytesIsRefused() throws Exception {
        upload(BIKE, new byte[5 * 1024 * 1024 + 1]).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail", containsString("5 MB")));
    }

    @Test
    void anUploadWithoutAFileIsRefused() throws Exception {
        mockMvc.perform(multipart(BIKE + "/images")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("file"));
    }

    @Test
    void anUnknownMotorcycleIs404Everywhere() throws Exception {
        String missing = "/api/admin/motorcycles/missing";
        upload(missing, TestImages.webp("lossy")).andExpect(status().isNotFound());
        putJson(missing + "/images", "[]").andExpect(status().isNotFound());
        putJson(missing + "/sprite/lamp", "null").andExpect(status().isNotFound());
        putJson(missing + "/sprite/wheels", "null").andExpect(status().isNotFound());
        mockMvc.perform(delete(missing + "/sprite")).andExpect(status().isNotFound());
        mockMvc.perform(delete(missing + "/log/" + UUID.randomUUID())).andExpect(status().isNotFound());
        assertThat(files()).isEmpty();
    }

    @Test
    void theGalleryIsSavedInTheOrderItIsSent() throws Exception {
        String a = addImage(BIKE);
        String b = addImage(BIKE);

        putJson(BIKE + "/images", "[" + texts(b, "Motorn", false) + "," + texts(a, "", false) + "]")
                .andExpect(status().isNoContent());

        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.images[*].id", contains(b, a)))
                .andExpect(jsonPath("$.images[0].alt").value("Motorn"));
    }

    /** In both directions, so that the unique index is met whichever row is written first. */
    @Test
    void theCoverCanBeMovedToAnyOtherImage() throws Exception {
        String a = addImage(BIKE);
        String b = addImage(BIKE);
        for (boolean firstIsCover : new boolean[]{true, false, true}) {
            putJson(BIKE + "/images", "[" + texts(a, "", firstIsCover) + "," + texts(b, "", !firstIsCover) + "]")
                    .andExpect(status().isNoContent());
            mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.images[*].cover", contains(firstIsCover, !firstIsCover)));
        }
    }

    @Test
    void twoCoversAreRefused() throws Exception {
        String a = addImage(BIKE);
        String b = addImage(BIKE);
        putJson(BIKE + "/images", "[" + texts(a, "", true) + "," + texts(b, "", true) + "]")
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("cover"));
        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.images[*].cover", contains(false, false)));
    }

    @Test
    void theGalleryMustHaveEveryImageExactlyOnce() throws Exception {
        String a = addImage(BIKE);
        String b = addImage(BIKE);
        String foreign = addImage(OTHER_BIKE);
        for (List<String> ids : List.of(List.of(a), List.of(a, a), List.of(a, b, foreign))) {
            putJson(BIKE + "/images", ids.stream().map(id -> texts(id, "Ändrad", false)).toList().toString())
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("images"));
        }
        putJson(BIKE + "/images", "[null]").andExpect(status().isBadRequest());
        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.images[*].alt", contains("", "")));
    }

    private static String shown(String id, boolean cover, String visibility) {
        return """
                {"id":"%s","alt":"","altEn":"","cover":%s,"visibility":"%s"}""".formatted(id, cover, visibility);
    }

    @Test
    void aHiddenImageIsOnlyInAdmin() throws Exception {
        String featured = addImage(BIKE);
        String hidden = addImage(BIKE);
        addLog(logJson("Ny kedja", use(featured, "NORMAL") + "," + use(hidden, "NORMAL"), "null")).andExpect(status().isCreated());

        putJson(BIKE + "/images", "[" + shown(featured, true, "FEATURED") + "," + shown(hidden, false, "HIDDEN") + "]")
                .andExpect(status().isNoContent());

        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.images[*].id", contains(featured)))
                .andExpect(jsonPath("$.images[0].visibility").value("FEATURED"))
                .andExpect(jsonPath("$.log[0].images[*].image.id", contains(featured)));
        mockMvc.perform(get(BIKE)).andExpect(jsonPath("$.images[*].visibility", contains("FEATURED", "HIDDEN")))
                .andExpect(jsonPath("$.log[0].images[*].image.id", contains(featured, hidden)));
        // Without visibility the old one stays.
        putJson(BIKE + "/images", "[" + texts(featured, "", true) + "," + texts(hidden, "", false) + "]")
                .andExpect(status().isNoContent());
        mockMvc.perform(get(BIKE)).andExpect(jsonPath("$.images[*].visibility", contains("FEATURED", "HIDDEN")));
    }

    @Test
    void theVisibilityIsChecked() throws Exception {
        String id = addImage(BIKE);
        putJson(BIKE + "/images", "[" + shown(id, true, "HIDDEN") + "]").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("cover"));
        putJson(BIKE + "/images", "[" + shown(id, false, "SECRET") + "]").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("visibility"));
    }

    @Test
    void aDeletedImageIsGoneFromTheGalleryTheLogAndTheDisk() throws Exception {
        String kept = addImage(BIKE);
        String deleted = addImage(BIKE);
        putJson(BIKE + "/images", "[" + texts(kept, "", false) + "," + texts(deleted, "", true) + "]");
        addLog(logJson("Kedja", use(deleted, "BEFORE") + "," + use(kept, "AFTER"), "null")).andExpect(status().isCreated());
        assertThat(files()).hasSize(2);

        mockMvc.perform(delete(BIKE + "/images/" + deleted)).andExpect(status().isNoContent());

        assertThat(files()).hasSize(1);
        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.images[*].id", contains(kept)))
                .andExpect(jsonPath("$.images[0].cover").value(false))
                .andExpect(jsonPath("$.log[0].images[*].image.id", contains(kept)));
        mockMvc.perform(delete(BIKE + "/images/" + deleted)).andExpect(status().isNotFound());
    }

    @Test
    void anImageCannotBeDeletedThroughAnotherMotorcycle() throws Exception {
        String foreign = addImage(OTHER_BIKE);
        mockMvc.perform(delete(BIKE + "/images/" + foreign)).andExpect(status().isNotFound());
        assertThat(files()).hasSize(1);
    }

    private ResultActions replaceFile(String imageId, byte[] content) throws Exception {
        MockMultipartHttpServletRequestBuilder request = multipart(HttpMethod.PUT, BIKE + "/images/" + imageId + "/file");
        return mockMvc.perform(request.file(new MockMultipartFile("file", "p.webp", "image/webp", content)));
    }

    @Test
    void anEditedPhotoKeepsItsTextsCoverAndPlaceInTheLog() throws Exception {
        String id = addImage(BIKE);
        putJson(BIKE + "/images", "[" + texts(id, "Motorn", true) + "]");
        addLog(logJson("Kedja", use(id, "BEFORE"), "null"));
        String oldUrl = read(mockMvc.perform(get(PUBLIC)), "$.images[0].imageUrl");

        String newUrl = read(replaceFile(id, TestImages.webp("lossless")).andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id)), "$.imageUrl");

        assertThat(newUrl).isNotEqualTo(oldUrl);
        assertThat(files()).containsExactly(file(newUrl));
        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.images[0].imageUrl").value(newUrl))
                .andExpect(jsonPath("$.images[0].alt").value("Motorn")).andExpect(jsonPath("$.images[0].cover").value(true))
                .andExpect(jsonPath("$.log[0].images[0].image.imageUrl").value(newUrl));
    }

    @Test
    void aPhotoCannotBeReplacedThroughAnotherMotorcycleOrWithAnotherFormat() throws Exception {
        String foreign = addImage(OTHER_BIKE);
        replaceFile(foreign, TestImages.webp("lossless")).andExpect(status().isNotFound());
        replaceFile(addImage(BIKE), TestImages.png(40, 30)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("file"));
        assertThat(files()).hasSize(2);
    }

    // Sprite

    @Test
    void aNewSpriteIsSavedUnchangedAndTheOldOneIsKept() throws Exception {
        byte[] png = TestImages.png(120, 64);
        String first = read(putSprite(png, "80", "16", "3", "6").andExpect(status().isOk())
                .andExpect(jsonPath("$.lamp.x").value(80)).andExpect(jsonPath("$.lamp.h").value(6)), "$.imageUrl");
        String second = read(putSprite(png).andExpect(jsonPath("$.lamp").value(nullValue())), "$.imageUrl");

        assertThat(file(first)).hasBinaryContent(png);
        assertThat(file(second)).hasBinaryContent(png);
        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.sprite.imageUrl").value(second));
        assertThat(jdbc.sql("""
                        select s.image_url from motorcycle_sprite s join motorcycle m on m.id = s.motorcycle_id
                        where m.slug = 'ktm-690-smc' and not s.is_current""").query(String.class).list())
                .containsExactlyInAnyOrder(BUNDLED_SPRITE, first);
    }

    @Test
    void aSpriteOfAnotherSizeOrFormatIsRefused() throws Exception {
        for (byte[] file : List.of(TestImages.png(120, 65), TestImages.png(240, 128), TestImages.png(64, 120))) {
            putSprite(file).andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("file"))
                    .andExpect(jsonPath("$.detail", containsString("120x64")));
        }
        putSprite(TestImages.encode(120, 64, "gif")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("file"));
        assertThat(files()).isEmpty();
        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.sprite.imageUrl").value(BUNDLED_SPRITE));
    }

    @Test
    void aLampOutsideTheSpriteIsRefused() throws Exception {
        putSprite(TestImages.png(120, 64), "118", "16", "3", "6").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("lampW"));
        putSprite(TestImages.png(120, 64), "80", "16", "3").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("lampH"));
        putJson(BIKE + "/sprite/lamp", """
                {"x":1,"y":64,"w":1,"h":1}""").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("lampY"));
        assertThat(files()).isEmpty();
    }

    @Test
    void theLampIsMovedWithoutANewFile() throws Exception {
        putJson(BIKE + "/sprite/lamp", """
                {"x":10,"y":11,"w":2,"h":3}""").andExpect(status().isOk()).andExpect(jsonPath("$.x").value(10));
        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.sprite.lamp.y").value(11))
                .andExpect(jsonPath("$.sprite.imageUrl").value(BUNDLED_SPRITE));
    }

    @Test
    void nullRemovesTheLamp() throws Exception {
        putJson(BIKE + "/sprite/lamp", "null").andExpect(status().isOk()).andExpect(content().string("null"));
        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.sprite.lamp").value(nullValue()));
    }

    @Test
    void anEmptyLampIsAMistake() throws Exception {
        putJson(BIKE + "/sprite/lamp", "{}").andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("lampX"));
        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.sprite.lamp.x").value(88));
    }

    @Test
    void theWheelsAreMovedWithoutANewFile() throws Exception {
        putJson(BIKE + "/sprite/wheels", """
                {"rearX":26,"rearY":48,"frontX":94,"frontY":47,"radius":14}""").andExpect(status().isOk())
                .andExpect(jsonPath("$.rearX").value(26));
        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.sprite.wheels.frontY").value(47))
                .andExpect(jsonPath("$.sprite.wheels.radius").value(14))
                .andExpect(jsonPath("$.sprite.imageUrl").value(BUNDLED_SPRITE));
    }

    @Test
    void nullRemovesTheWheels() throws Exception {
        putJson(BIKE + "/sprite/wheels", "null").andExpect(status().isOk()).andExpect(content().string("null"));
        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.sprite.wheels").value(nullValue()));
    }

    @Test
    void wheelsOutsideTheSpriteAreRefused() throws Exception {
        putJson(BIKE + "/sprite/wheels", """
                {"rearX":10,"rearY":48,"frontX":94,"frontY":48,"radius":14}""").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("radius"));
    }

    @Test
    void emptyWheelsAreAMistake() throws Exception {
        putJson(BIKE + "/sprite/wheels", "{}").andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("rearX"));
    }

    @Test
    void withoutASpriteTheFallbackIsShownAndThereIsNoLampToMove() throws Exception {
        String url = read(putSprite(TestImages.png(120, 64)), "$.imageUrl");

        mockMvc.perform(delete(BIKE + "/sprite")).andExpect(status().isNoContent());

        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.sprite").value(nullValue()));
        assertThat(file(url)).exists();
        putJson(BIKE + "/sprite/lamp", "null").andExpect(status().isNotFound());
        putJson(BIKE + "/sprite/wheels", "null").andExpect(status().isNotFound());
    }

    // Log

    @Test
    void aLogEntryIsCreatedWithItsImagesInOrder() throws Exception {
        String before = addImage(BIKE);
        String after = addImage(BIKE);

        addLog(logJson("Ny kedja", use(after, "AFTER") + "," + use(before, "BEFORE"), "null"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.version").value(0))
                .andExpect(jsonPath("$.date").value("2025-05-01"));

        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.log[0].title").value("Ny kedja"))
                .andExpect(jsonPath("$.log[0].titleEn").value("New chain"))
                .andExpect(jsonPath("$.log[0].category").value("ENGINE"))
                .andExpect(jsonPath("$.log[0].images[*].image.id", contains(after, before)))
                .andExpect(jsonPath("$.log[0].images[*].role", contains("AFTER", "BEFORE")));
    }

    @Test
    void thumbnailsAndCaptionsAreSavedPerImage() throws Exception {
        String chosen = """
                {"imageId":"%s","role":"NORMAL","thumbnail":true,"caption":"Slitet drev","captionEn":"Worn sprocket"}"""
                .formatted(addImage(BIKE));

        addLog(logJson("Kedja", chosen + "," + use(addImage(BIKE), "NORMAL"), "null")).andExpect(status().isCreated());

        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.log[0].images[*].thumbnail", contains(true, false)))
                .andExpect(jsonPath("$.log[0].images[*].caption", contains("Slitet drev", "")))
                .andExpect(jsonPath("$.log[0].images[0].captionEn").value("Worn sprocket"));
    }

    @Test
    void aFifthThumbnailIsRefused() throws Exception {
        List<String> images = new ArrayList<>();
        for (int i = 0; i < 5; i++) {
            images.add("""
                    {"imageId":"%s","role":"NORMAL","thumbnail":true}""".formatted(addImage(BIKE)));
        }
        addLog(logJson("Kedja", String.join(",", images), "null")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("images"));
    }

    /** An entry that was written with the wrong date is moved, and the page shows the newest first. */
    @Test
    void theDateOfAnEntryCanBeChangedAfterwards() throws Exception {
        String id = read(addLog(logJson("Först", "", "null")), "$.id");
        addLog(logJson("Sedan", "", "null"));

        putJson(BIKE + "/log/" + id, logJson("Först", "", "0").replace("2025-05-01", "2025-06-01")).andExpect(status().isOk());

        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.log[*].title", contains("Först", "Sedan")));
    }

    @Test
    void aLogEntryIsUpdatedAndGetsANewVersion() throws Exception {
        String image = addImage(BIKE);
        String id = read(addLog(logJson("Kedja", use(image, "NORMAL"), "null")), "$.id");

        putJson(BIKE + "/log/" + id, logJson("Ny kedja", "", "0")).andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(1));

        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.log[0].title").value("Ny kedja"))
                .andExpect(jsonPath("$.log[0].version").value(1)).andExpect(jsonPath("$.log[0].images", empty()));
    }

    @Test
    void anOldVersionIs409AndChangesNothing() throws Exception {
        String id = read(addLog(logJson("Kedja", "", "null")), "$.id");
        putJson(BIKE + "/log/" + id, logJson("Först", "", "0")).andExpect(status().isOk());

        putJson(BIKE + "/log/" + id, logJson("För sent", "", "0")).andExpect(status().isConflict())
                .andExpect(jsonPath("$.currentVersion").value(1));

        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.log[0].title").value("Först"));
    }

    /** When two requests read the same version at the same time, only the database can tell. */
    @Test
    void theDatabaseAlsoChecksTheVersion() throws Exception {
        UUID id = UUID.fromString(read(addLog(logJson("Kedja", "", "null")), "$.id"));
        UUID motorcycleId = jdbc.sql("select id from motorcycle where slug = 'ktm-690-smc'").query(UUID.class).single();
        LogEntry entry = new LogEntry(id, LocalDate.of(2025, 5, 1), LogCategory.OTHER, "Ändrad", "", "", "", List.of(), 0);
        Instant at = Instant.parse("2026-01-01T10:00:00Z");

        assertThat(logStore.update(motorcycleId, entry, at)).isTrue();
        assertThat(logStore.update(motorcycleId, entry, at)).isFalse();
    }

    @Test
    void anUpdateWithoutAVersionIsRefused() throws Exception {
        String id = read(addLog(logJson("Kedja", "", "null")), "$.id");
        putJson(BIKE + "/log/" + id, logJson("Kedja", "", "null")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("version"));
    }

    @Test
    void anImageFromAnotherMotorcycleIsRefusedInTheLog() throws Exception {
        String foreign = addImage(OTHER_BIKE);
        String id = read(addLog(logJson("Kedja", "", "null")), "$.id");

        addLog(logJson("Ny", use(foreign, "NORMAL"), "null")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("images"));
        putJson(BIKE + "/log/" + id, logJson("Ny", use(foreign, "NORMAL"), "0")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("images"));

        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.log[*].title", contains("Kedja")));
    }

    @Test
    void anInvalidLogEntryNamesTheField() throws Exception {
        addLog(logJson("", "", "null")).andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("title"));
        addLog(logJson("A", "", "null").replace("ENGINE", "WHEELS")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("category"));
        addLog(logJson("A", "", "null").replace("2025-05-01", "2025-02-30")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("date"));
    }

    @Test
    void aDeletedLogEntryLeavesItsImagesInTheGallery() throws Exception {
        String image = addImage(BIKE);
        String id = read(addLog(logJson("Kedja", use(image, "NORMAL"), "null")), "$.id");

        mockMvc.perform(delete(OTHER_BIKE + "/log/" + id)).andExpect(status().isNotFound());
        mockMvc.perform(delete(BIKE + "/log/" + id)).andExpect(status().isNoContent());

        mockMvc.perform(get(PUBLIC)).andExpect(jsonPath("$.log", empty()))
                .andExpect(jsonPath("$.images[*].id", contains(image)));
        mockMvc.perform(delete(BIKE + "/log/" + id)).andExpect(status().isNotFound());
    }
}
