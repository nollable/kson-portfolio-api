package nu.kson.portfolio;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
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
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The engine sounds in admin, from request to Postgres and the disk, read back through the public API. Every test is
 * rolled back, so the motorcycles from the migration stay as they were.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class SoundEndToEndTest {

    private static final String SOUNDS = "/api/admin/sounds";
    private static final byte[] MP3 = "ID3 a harley".getBytes(StandardCharsets.US_ASCII);
    private static final byte[] OTHER_MP3 = "ID3 another harley".getBytes(StandardCharsets.US_ASCII);

    @TempDir
    static Path imagesDir;

    @DynamicPropertySource
    static void images(DynamicPropertyRegistry registry) {
        registry.add("app.images.dir", () -> imagesDir.toString());
    }

    private final MockMvc mockMvc;

    @Autowired
    SoundEndToEndTest(WebApplicationContext context) {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    @BeforeEach
    void emptyFolder() throws IOException {
        for (Path file : files()) {
            Files.delete(file);
        }
    }

    private static List<Path> files() throws IOException {
        Path folder = imagesDir.resolve("engine-sounds");
        if (!Files.exists(folder)) {
            return List.of();
        }
        try (Stream<Path> files = Files.list(folder)) {
            return files.toList();
        }
    }

    private ResultActions send(HttpMethod method, String url, byte[] file, String... params) throws Exception {
        MockMultipartHttpServletRequestBuilder request = multipart(method, url)
                .file(new MockMultipartFile("file", "x.mp3", "audio/mpeg", file));
        for (int i = 0; i < params.length; i += 2) {
            request.param(params[i], params[i + 1]);
        }
        return mockMvc.perform(request);
    }

    private ResultActions create(String name, byte[] file) throws Exception {
        return send(HttpMethod.POST, SOUNDS, file, "name", name, "category", "ENGINE", "start", "0.5", "loopStart", "3", "loopEnd", "12.25", "volume", "0.8");
    }

    private String add(String name) throws Exception {
        return read(create(name, MP3).andExpect(status().isCreated()), "$.id");
    }

    private ResultActions putRev(String id) throws Exception {
        return send(HttpMethod.PUT, SOUNDS + "/" + id + "/parts/REV", MP3, "start", "0", "end", "2.5");
    }

    private ResultActions putJson(String url, String json) throws Exception {
        return mockMvc.perform(put(url).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private ResultActions update(String id, String loopEnd, long version) throws Exception {
        return putJson(SOUNDS + "/" + id, """
                {"name":"Night Train","category":"ENGINE","start":1,"loopStart":4,"loopEnd":%s,"volume":1.2,"rev":{"start":0.5,"end":2},
                 "credit":"Someone, CC BY 4.0","sourceUrl":"https://freesound.org/s/1/","version":%d}""".formatted(loopEnd, version));
    }

    private ResultActions choose(String slug, String recordingId) throws Exception {
        int version = JsonPath.read(mockMvc.perform(get("/api/admin/motorcycles/" + slug)).andReturn().getResponse()
                .getContentAsString(), "$.version");
        return putJson("/api/admin/motorcycles/" + slug, """
                {"name":"Bike","summary":"Text","status":"SOLD","hidden":false,"engineSound":"SINGLE","fuseBox":false,
                 "fallbackShape":"NAKED","engineRecordingId":%s,"version":%d}""".formatted(recordingId == null ? null : "\"" + recordingId + "\"", version));
    }

    private ResultActions publicBike(String slug) throws Exception {
        return mockMvc.perform(get("/api/motorcycles/" + slug)).andExpect(status().isOk());
    }

    private static String read(ResultActions result, String path) throws Exception {
        return JsonPath.read(result.andReturn().getResponse().getContentAsString(), path);
    }

    @Test
    void anUploadedSoundIsSavedUnchangedAndServed() throws Exception {
        ResultActions created = create("Harley", MP3).andExpect(status().isCreated())
                .andExpect(jsonPath("$.start").value(0.5)).andExpect(jsonPath("$.loopStart").value(3.0))
                .andExpect(jsonPath("$.loopEnd").value(12.25)).andExpect(jsonPath("$.volume").value(0.8))
                .andExpect(jsonPath("$.rev").value(nullValue())).andExpect(jsonPath("$.version").value(0));

        mockMvc.perform(get(read(created, "$.audioUrl"))).andExpect(status().isOk())
                .andExpect(content().contentType("audio/mpeg")).andExpect(content().bytes(MP3));
    }

    @Test
    void theListIsInAlphabeticalOrder() throws Exception {
        add("KTM 690");
        add("bandit");
        add("Harley");
        mockMvc.perform(get(SOUNDS)).andExpect(jsonPath("$[*].name", contains("bandit", "Harley", "KTM 690")));
    }

    @Test
    void oneSoundCanBeUsedByManyMotorcycles() throws Exception {
        String id = add("Singel");
        choose("ktm-450-exc", id).andExpect(status().isOk()).andExpect(jsonPath("$.engineRecording.id").value(id));
        choose("honda-crf450r-2009", id).andExpect(status().isOk());

        publicBike("ktm-450-exc").andExpect(jsonPath("$.engineRecording.name").value("Singel"))
                .andExpect(jsonPath("$.engineSound").value("SINGLE"));
        publicBike("honda-crf450r-2009").andExpect(jsonPath("$.engineRecording.id").value(id));
        publicBike("ktm-690-smc").andExpect(jsonPath("$.engineRecording").value(nullValue()));
    }

    @Test
    void aChangedSoundIsChangedOnTheMotorcycle() throws Exception {
        String id = add("Harley");
        putRev(id).andExpect(status().isOk()).andExpect(jsonPath("$.rev.end").value(2.5));
        choose("ktm-690-smc", id);

        update(id, "9", 1).andExpect(status().isOk()).andExpect(jsonPath("$.version").value(2));

        publicBike("ktm-690-smc").andExpect(jsonPath("$.engineRecording.loopEnd").value(9.0))
                .andExpect(jsonPath("$.engineRecording.rev.start").value(0.5))
                .andExpect(jsonPath("$.engineRecording.credit").value("Someone, CC BY 4.0"))
                .andExpect(jsonPath("$.engineRecording.sourceUrl").value("https://freesound.org/s/1/"));
    }

    @Test
    void aSoundCanBeTakenAwayFromAMotorcycle() throws Exception {
        choose("ktm-690-smc", add("Harley"));
        choose("ktm-690-smc", null).andExpect(jsonPath("$.engineRecording").value(nullValue()));
    }

    @Test
    void anOldVersionIs409AndChangesNothing() throws Exception {
        String id = add("Harley");
        update(id, "9", 0).andExpect(status().isOk());
        update(id, "11", 0).andExpect(status().isConflict());
        mockMvc.perform(get(SOUNDS)).andExpect(jsonPath("$[0].loopEnd").value(9.0));
    }

    @Test
    void aReplacedFileGetsNewTimesAndTheOldOneIsRemoved() throws Exception {
        String id = add("Harley");
        String url = read(send(HttpMethod.PUT, SOUNDS + "/" + id + "/audio", OTHER_MP3, "start", "0", "loopStart", "1", "loopEnd", "5")
                .andExpect(status().isOk()).andExpect(jsonPath("$.loopEnd").value(5.0))
                .andExpect(jsonPath("$.name").value("Harley")).andExpect(jsonPath("$.volume").value(0.8)), "$.audioUrl");

        assertThat(files()).hasSize(1);
        mockMvc.perform(get(url)).andExpect(content().bytes(OTHER_MP3));
    }

    /** The body of an update, with only what matters for the parts. */
    private ResultActions updateParts(String id, String parts, long version) throws Exception {
        return putJson(SOUNDS + "/" + id, """
                {"name":"Harley","category":"ENGINE","start":0.5,"loopStart":3,"loopEnd":9,"volume":1,%s,"version":%d}"""
                .formatted(parts, version));
    }

    @Test
    void aPartWithAFileOfItsOwnCanBeReplacedAndRemoved() throws Exception {
        String id = add("Harley");
        putRev(id);
        String url = read(putRev(id).andExpect(status().isOk()), "$.rev.audioUrl");
        assertThat(files()).hasSize(2);

        updateParts(id, "\"rev\":{\"audioUrl\":\"" + url + "\",\"start\":1,\"end\":2}", 2).andExpect(status().isOk())
                .andExpect(jsonPath("$.rev.audioUrl").value(url)).andExpect(jsonPath("$.rev.start").value(1.0));
        assertThat(files()).hasSize(2);

        updateParts(id, "\"rev\":null", 3).andExpect(status().isOk()).andExpect(jsonPath("$.rev").value(nullValue()));
        assertThat(files()).hasSize(1);
    }

    @Test
    void allPartsCanBeInOneFile() throws Exception {
        ResultActions created = send(HttpMethod.POST, SOUNDS, MP3, "name", "Harley", "category", "ENGINE", "start", "8", "startEnd", "10",
                "loopStart", "1", "loopEnd", "5", "volume", "1", "revStart", "6", "revEnd", "7", "leaveStart", "6", "leaveEnd", "9")
                .andExpect(status().isCreated()).andExpect(jsonPath("$.startEnd").value(10.0));
        String id = read(created, "$.id");
        String url = read(created, "$.audioUrl");
        assertThat(files()).hasSize(1);

        choose("ktm-690-smc", id);
        publicBike("ktm-690-smc").andExpect(jsonPath("$.engineRecording.rev.audioUrl").value(url))
                .andExpect(jsonPath("$.engineRecording.leave.audioUrl").value(url))
                .andExpect(jsonPath("$.engineRecording.leave.end").value(9.0));

        updateParts(id, "\"rev\":null,\"leave\":null", 0).andExpect(status().isOk());
        assertThat(files()).hasSize(1);
    }

    @Test
    void aNewFileDropsThePartsThatWereInTheOldOne() throws Exception {
        String id = add("Harley");
        updateParts(id, "\"leave\":{\"start\":6,\"end\":9}", 0);
        putRev(id);
        send(HttpMethod.PUT, SOUNDS + "/" + id + "/audio", OTHER_MP3, "start", "0", "loopStart", "1", "loopEnd", "5")
                .andExpect(status().isOk()).andExpect(jsonPath("$.leave").value(nullValue())).andExpect(jsonPath("$.rev.end").value(2.5));
        assertThat(files()).hasSize(2);
    }

    @Test
    void aPartCannotUseTheFileOfAnotherSound() throws Exception {
        String other = read(create("Bandit", MP3), "$.audioUrl");
        updateParts(add("Harley"), "\"rev\":{\"audioUrl\":\"" + other + "\",\"start\":1,\"end\":2}", 0)
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("audioUrl"));
        assertThat(files()).hasSize(2);
    }

    @Test
    void anUnknownPartOrAPartOnMusicIsRefused() throws Exception {
        String music = read(createIn("MUSIC", "SPEAKERS", "Blues"), "$.id");
        putRev(music).andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("category"));
        send(HttpMethod.PUT, SOUNDS + "/" + music + "/parts/HORN", MP3, "start", "0", "end", "2").andExpect(status().isBadRequest());
        assertThat(files()).hasSize(1);
    }

    @Test
    void aDeletedSoundGivesTheMotorcycleItsSimpleSoundBack() throws Exception {
        String id = add("Harley");
        putRev(id);
        choose("ktm-690-smc", id);

        mockMvc.perform(delete(SOUNDS + "/" + id)).andExpect(status().isNoContent());

        assertThat(files()).isEmpty();
        mockMvc.perform(get(SOUNDS)).andExpect(jsonPath("$", empty()));
        publicBike("ktm-690-smc").andExpect(jsonPath("$.engineRecording").value(nullValue()))
                .andExpect(jsonPath("$.engineSound").value("SINGLE"));
        mockMvc.perform(delete(SOUNDS + "/" + id)).andExpect(status().isNotFound());
    }

    @Test
    void aFileThatIsNotASoundIsRefusedAndNeverSaved() throws Exception {
        create("Harley", "GIF89a".getBytes(StandardCharsets.US_ASCII)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("file")).andExpect(jsonPath("$.detail", containsString("MP3")));
        create("Harley", new byte[0]).andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("file"));
        assertThat(files()).isEmpty();
    }

    @Test
    void timesThatDoNotAddUpLeaveNoFileBehind() throws Exception {
        send(HttpMethod.POST, SOUNDS, MP3, "name", "Harley", "category", "ENGINE", "start", "0", "loopStart", "3", "loopEnd", "2", "volume", "1")
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("loopEnd"));
        send(HttpMethod.POST, SOUNDS, MP3, "name", "Harley").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("start"));
        assertThat(files()).isEmpty();
    }

    @Test
    void aMotorcycleCannotChooseASoundThatDoesNotExist() throws Exception {
        choose("ktm-690-smc", UUID.randomUUID().toString()).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("engineRecordingId"));
    }

    private ResultActions createIn(String category, String placement, String name) throws Exception {
        return send(HttpMethod.POST, SOUNDS, MP3, "name", name, "category", category, "placement", placement, "start", "0",
                "loopStart", "0", "loopEnd", "8", "volume", "1", "credit", "Someone", "sourceUrl", "https://freesound.org/s/2/");
    }

    @Test
    void onlyWhatIsPlacedInTheGarageIsPublic() throws Exception {
        add("Harley");
        createIn("MUSIC", "SPEAKERS", "Blues").andExpect(status().isCreated()).andExpect(jsonPath("$.placement").value("SPEAKERS"));
        createIn("EFFECT", "LAMP", "Klick").andExpect(status().isCreated());
        createIn("MUSIC", "", "Sparad").andExpect(status().isCreated()).andExpect(jsonPath("$.placement").value(nullValue()));

        mockMvc.perform(get("/api/garage-sounds")).andExpect(status().isOk())
                .andExpect(jsonPath("$[*].name", contains("Blues", "Klick")))
                .andExpect(jsonPath("$[0].category").value("MUSIC")).andExpect(jsonPath("$[0].credit").value("Someone"));
    }

    @Test
    void aSoundCanChangeCategoryAndLeavesItsPlace() throws Exception {
        String id = read(createIn("MUSIC", "SPEAKERS", "Regn"), "$.id");
        putJson(SOUNDS + "/" + id, """
                {"name":"Regn","category":"AMBIENCE","placement":"SPEAKERS","start":0,"loopStart":0,"loopEnd":8,"volume":1,
                 "version":0}""").andExpect(status().isOk()).andExpect(jsonPath("$.category").value("AMBIENCE"))
                .andExpect(jsonPath("$.placement").value(nullValue()));
        mockMvc.perform(get("/api/garage-sounds")).andExpect(jsonPath("$", empty()));
    }

    @Test
    void aSoundNeedsAKnownCategory() throws Exception {
        send(HttpMethod.POST, SOUNDS, MP3, "name", "X", "start", "0", "loopStart", "0", "loopEnd", "8", "volume", "1")
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.field").value("category"));
        createIn("NOISE", "", "X").andExpect(status().isBadRequest());
        assertThat(files()).isEmpty();
    }
}
