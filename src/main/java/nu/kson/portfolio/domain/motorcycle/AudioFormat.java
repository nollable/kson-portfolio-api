package nu.kson.portfolio.domain.motorcycle;

import java.util.Optional;

/** The sound files an engine can have: those every browser can play. Recognised by the first bytes, never by the name. */
public enum AudioFormat {
    MP3("mp3"),
    WAV("wav"),
    OGG("ogg");

    private final String extension;

    AudioFormat(String extension) {
        this.extension = extension;
    }

    public String extension() {
        return extension;
    }

    public static Optional<AudioFormat> detect(byte[] content) {
        if (content == null) {
            return Optional.empty();
        }
        if (startsWith(content, 0, "ID3") || isMp3Frame(content)) {
            return Optional.of(MP3);
        }
        if (startsWith(content, 0, "RIFF") && startsWith(content, 8, "WAVE")) {
            return Optional.of(WAV);
        }
        return startsWith(content, 0, "OggS") ? Optional.of(OGG) : Optional.empty();
    }

    /** An MP3 without tags starts directly with a frame: eleven set bits, then a known version and layer III. */
    private static boolean isMp3Frame(byte[] content) {
        return content.length > 3 && (content[0] & 0xFF) == 0xFF && (content[1] & 0xE0) == 0xE0
                && (content[1] & 0x18) != 0x08 && (content[1] & 0x06) == 0x02;
    }

    private static boolean startsWith(byte[] content, int offset, String expected) {
        if (content.length < offset + expected.length()) {
            return false;
        }
        for (int i = 0; i < expected.length(); i++) {
            if (content[offset + i] != expected.charAt(i)) {
                return false;
            }
        }
        return true;
    }
}
