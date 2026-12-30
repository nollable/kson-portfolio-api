package nu.kson.portfolio.domain.motorcycle;

import nu.kson.portfolio.domain.DomainValidationException;

/** Where the headlight is, in the sprite's own pixels. */
public record Lamp(int x, int y, int w, int h) {

    public Lamp {
        requireInside("lampX", x >= 0 && x < Sprite.WIDTH);
        requireInside("lampY", y >= 0 && y < Sprite.HEIGHT);
        requireInside("lampW", w > 0 && w <= Sprite.WIDTH - x);
        requireInside("lampH", h > 0 && h <= Sprite.HEIGHT - y);
    }

    /** All four or none. Null when none is given. */
    public static Lamp ofNullable(Integer x, Integer y, Integer w, Integer h) {
        if (x == null && y == null && w == null && h == null) {
            return null;
        }
        return new Lamp(given("lampX", x), given("lampY", y), given("lampW", w), given("lampH", h));
    }

    private static int given(String field, Integer value) {
        if (value == null) {
            throw new DomainValidationException(field, "The lamp needs x, y, w and h, or none of them");
        }
        return value;
    }

    private static void requireInside(String field, boolean inside) {
        if (!inside) {
            throw new DomainValidationException(field,
                    "The lamp must be inside the sprite, " + Sprite.WIDTH + "x" + Sprite.HEIGHT + " pixels");
        }
    }
}
