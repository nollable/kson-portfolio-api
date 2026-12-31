package nu.kson.portfolio.adapter.in.web;

import java.util.UUID;

/** One image in the list that saves the whole gallery. */
public record GalleryImageRequest(UUID id, String alt, String altEn, Boolean cover) {
}
