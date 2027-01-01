package nu.kson.portfolio.adapter.out.glances;

/** The machine did not answer, or answered with something else than Glances does. */
class GlancesException extends RuntimeException {

    GlancesException(String message, Throwable cause) {
        super(message, cause);
    }
}
