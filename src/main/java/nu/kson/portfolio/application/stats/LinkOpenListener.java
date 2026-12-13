package nu.kson.portfolio.application.stats;

/** Told about every counted visit, so a tracked link can react when it is opened. */
@FunctionalInterface
public interface LinkOpenListener {

    LinkOpenListener NONE = visitor -> {
    };

    void visited(IdentifiedVisitor visitor);
}
