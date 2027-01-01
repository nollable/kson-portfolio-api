package nu.kson.portfolio.adapter.in.web;

import java.util.UUID;

/**
 * One image in the list that saves the whole gallery.
 *
 * @param visibility FEATURED, NORMAL or HIDDEN. Null keeps the one it has
 */
public record GalleryImageRequest(UUID id, String alt, String altEn, Boolean cover, String visibility) {
}
