package nu.kson.portfolio.domain.motorcycle;

/**
 * A motorcycle as it is shown in the garage.
 *
 * @param sprite null when the drawing for its {@link FallbackShape} is shown instead
 */
public record GarageMotorcycle(Motorcycle motorcycle, Sprite sprite) {
}
