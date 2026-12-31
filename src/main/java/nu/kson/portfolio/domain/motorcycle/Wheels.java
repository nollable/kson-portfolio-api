package nu.kson.portfolio.domain.motorcycle;

import nu.kson.portfolio.domain.DomainValidationException;

/**
 * Where the wheels are, in the sprite's own pixels, so that they can turn when the motorcycle rolls out.
 *
 * @param rearX  the middle of the hub, like the other three
 * @param radius of the rims, which must be inside the sprite
 */
public record Wheels(int rearX, int rearY, int frontX, int frontY, int radius) {

    public Wheels {
        requireInside("rearX", rearX >= 0 && rearX < Sprite.WIDTH);
        requireInside("rearY", rearY >= 0 && rearY < Sprite.HEIGHT);
        requireInside("frontX", frontX >= 0 && frontX < Sprite.WIDTH);
        requireInside("frontY", frontY >= 0 && frontY < Sprite.HEIGHT);
        requireInside("radius", radius > 0
                && radius <= Math.min(Math.min(rearX, frontX), Math.min(rearY, frontY))
                && radius <= Sprite.WIDTH - Math.max(rearX, frontX)
                && radius <= Sprite.HEIGHT - Math.max(rearY, frontY));
    }

    /** All five or none. Null when none is given. */
    public static Wheels ofNullable(Integer rearX, Integer rearY, Integer frontX, Integer frontY, Integer radius) {
        if (rearX == null && rearY == null && frontX == null && frontY == null && radius == null) {
            return null;
        }
        return new Wheels(given("rearX", rearX), given("rearY", rearY), given("frontX", frontX), given("frontY", frontY),
                given("radius", radius));
    }

    private static int given(String field, Integer value) {
        if (value == null) {
            throw new DomainValidationException(field, "The wheels need both hubs and the radius, or none of them");
        }
        return value;
    }

    private static void requireInside(String field, boolean inside) {
        if (!inside) {
            throw new DomainValidationException(field,
                    "The wheels must be inside the sprite, " + Sprite.WIDTH + "x" + Sprite.HEIGHT + " pixels");
        }
    }
}
