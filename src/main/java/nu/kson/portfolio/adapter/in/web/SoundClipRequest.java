package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.motorcycle.SoundCategory;
import nu.kson.portfolio.domain.motorcycle.SoundPlacement;

/**
 * Everything but the files, which have addresses of their own.
 *
 * @param placement null when it is only saved
 * @param startEnd  null when the start goes straight on into the loop
 * @param rev       {@code rev} and {@code leave} are null when the engine does not have them
 * @param version   the version the client read
 */
public record SoundClipRequest(String name, SoundCategory category, SoundPlacement placement, Double start, Double startEnd,
                               Double loopStart, Double loopEnd, Double volume, Part rev, Part leave, String credit,
                               String sourceUrl, Long version) {

    /** @param audioUrl null, or the address the client read. A new file is uploaded to an address of its own */
    public record Part(String audioUrl, Double start, Double end) {
    }
}
