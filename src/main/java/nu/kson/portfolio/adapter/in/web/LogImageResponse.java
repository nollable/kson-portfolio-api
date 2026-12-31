package nu.kson.portfolio.adapter.in.web;

public record LogImageResponse(MotorcycleImageResponse image, String role, boolean thumbnail, String caption,
                               String captionEn) {
}
