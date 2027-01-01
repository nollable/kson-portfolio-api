package nu.kson.portfolio.adapter.in.web;

import java.util.UUID;

public record MotorcycleImageResponse(UUID id, String imageUrl, int width, int height, String alt, String altEn,
                                      boolean cover, String visibility) {
}
