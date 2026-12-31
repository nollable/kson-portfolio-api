package nu.kson.portfolio.domain.motorcycle;

/**
 * A motorcycle as it is shown in the garage.
 *
 * @param sprite null when the drawing for its {@link FallbackShape} is shown instead
 * @param engineRecording null when it has the simple {@link EngineSound}
 */
public record GarageMotorcycle(Motorcycle motorcycle, Sprite sprite, EngineRecording engineRecording) {

    public GarageMotorcycle(Motorcycle motorcycle, Sprite sprite) {
        this(motorcycle, sprite, null);
    }
}
