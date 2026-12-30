package nu.kson.portfolio.domain.motorcycle;

/**
 * The pixel picture shown in the garage.
 *
 * @param lamp   null when the motorcycle stays dark with the garage light off
 * @param wheels null when the wheels do not turn as the motorcycle rolls out
 */
public record Sprite(String imageUrl, Lamp lamp, Wheels wheels) {

    public static final int WIDTH = 120;
    public static final int HEIGHT = 64;

    public Sprite {
        imageUrl = MotorcycleText.imagePath("imageUrl", imageUrl);
    }
}
