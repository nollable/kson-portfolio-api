package nu.kson.portfolio.adapter.in.web;

/**
 * Everything but the files, which have addresses of their own.
 *
 * @param revStart {@code revStart} and {@code revEnd} are required when the recording has a rev, and ignored otherwise
 * @param version  the version the client read
 */
public record EngineRecordingRequest(String name, Double start, Double loopStart, Double loopEnd, Double volume,
                                     Double revStart, Double revEnd, String credit, String sourceUrl, Long version) {
}
