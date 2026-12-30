package nu.kson.portfolio.domain.motorcycle;

/**
 * The pixel picture shown in the garage.
 *
 * @param lamp null when the motorcycle stays dark with the garage light off
 */
public record Sprite(String imageUrl, Lamp lamp) {

    public static final int WIDTH = 120;
    public static final int HEIGHT = 64;

    public Sprite {
        imageUrl = MotorcycleText.imagePath("imageUrl", imageUrl);
    }
}
