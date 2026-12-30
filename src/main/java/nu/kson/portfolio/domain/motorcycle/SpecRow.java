package nu.kson.portfolio.domain.motorcycle;

/** One row in the list of specifications. Empty English texts mean that the Swedish ones are shown. */
public record SpecRow(String label, String labelEn, String value, String valueEn) {

    static final int MAX_LABEL = 60;
    static final int MAX_VALUE = 200;
    private static final String FIELD = "specs";

    public SpecRow {
        label = MotorcycleText.required(FIELD, label, MAX_LABEL);
        labelEn = MotorcycleText.optional(FIELD, labelEn, MAX_LABEL);
        value = MotorcycleText.required(FIELD, value, MAX_VALUE);
        valueEn = MotorcycleText.optional(FIELD, valueEn, MAX_VALUE);
    }
}
