package nu.kson.portfolio.adapter.out.glances;

/** Nothing answered, or not in time. */
final class GlancesUnreachableException extends GlancesException {

    GlancesUnreachableException(String message, Throwable cause) {
        super(message, cause);
    }
}
