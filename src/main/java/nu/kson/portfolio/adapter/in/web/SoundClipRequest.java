package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.motorcycle.SoundCategory;
import nu.kson.portfolio.domain.motorcycle.SoundPlacement;

/**
 * Everything but the files, which have addresses of their own.
 *
 * @param placement null when it is only saved
 * @param revStart {@code revStart} and {@code revEnd} are required when the recording has a rev, and ignored otherwise
 * @param version  the version the client read
 */
public record SoundClipRequest(String name, SoundCategory category, SoundPlacement placement, Double start, Double loopStart, Double loopEnd, Double volume,
                                     Double revStart, Double revEnd, String credit, String sourceUrl, Long version) {
}
