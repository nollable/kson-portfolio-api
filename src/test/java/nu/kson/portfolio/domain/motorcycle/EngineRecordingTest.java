package nu.kson.portfolio.domain.motorcycle;

import nu.kson.portfolio.domain.DomainValidationException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class EngineRecordingTest {

    private static final String URL = "/api/images/engine-sounds/a.mp3";

    private static EngineRecording recording(double start, double loopStart, double loopEnd, double volume, String source) {
        return new EngineRecording(UUID.randomUUID(), " Harley ", URL, start, loopStart, loopEnd, volume, null, null, source, 0);
    }

    @Test
    void acceptsALoopFromTheVeryStart() {
        EngineRecording recording = recording(0, 0, 0.5, 2, null);
        assertThat(recording.name()).isEqualTo("Harley");
        assertThat(recording.credit()).isEmpty();
        assertThat(recording.sourceUrl()).isEmpty();
    }

    @ParameterizedTest
    @CsvSource({"-1,3,9,1,start", "NaN,3,9,1,start", "4,3,9,1,loopStart", "0,3,3.4,1,loopEnd", "0,3,601,1,loopEnd",
            "0,3,Infinity,1,loopEnd", "0,3,9,-0.1,volume", "0,3,9,2.1,volume", "0,3,9,NaN,volume"})
    void rejectsTimesAndVolumesThatDoNotAddUp(double start, double loopStart, double loopEnd, double volume, String field) {
        assertThatThrownBy(() -> recording(start, loopStart, loopEnd, volume, ""))
                .isInstanceOf(DomainValidationException.class).extracting("field").isEqualTo(field);
    }

    @ParameterizedTest
    @ValueSource(strings = {"javascript:alert(1)", "http://freesound.org/", "freesound.org"})
    void rejectsASourceThatIsNotASafeLink(String source) {
        assertThatThrownBy(() -> recording(0, 3, 9, 1, source))
                .isInstanceOf(DomainValidationException.class).extracting("field").isEqualTo("sourceUrl");
    }

    @Test
    void rejectsAThrottleThatEndsBeforeItStarts() {
        assertThatThrownBy(() -> new EngineRev(URL, 2, 1))
                .isInstanceOf(DomainValidationException.class).extracting("field").isEqualTo("revEnd");
    }

    @Test
    void recognisesTheFormatByTheFirstBytes() {
        assertThat(AudioFormat.detect("ID3abc".getBytes(StandardCharsets.US_ASCII))).contains(AudioFormat.MP3);
        assertThat(AudioFormat.detect(new byte[]{(byte) 0xFF, (byte) 0xFB, (byte) 0x90, 0})).contains(AudioFormat.MP3);
        assertThat(AudioFormat.detect("RIFF0000WAVE".getBytes(StandardCharsets.US_ASCII))).contains(AudioFormat.WAV);
        assertThat(AudioFormat.detect("OggS".getBytes(StandardCharsets.US_ASCII))).contains(AudioFormat.OGG);
    }

    @Test
    void doesNotTakeAPictureForASound() {
        assertThat(AudioFormat.detect(new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0})).isEmpty();
        assertThat(AudioFormat.detect("RIFF0000WEBP".getBytes(StandardCharsets.US_ASCII))).isEmpty();
        assertThat(AudioFormat.detect(null)).isEmpty();
    }
}
