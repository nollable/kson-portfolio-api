package nu.kson.portfolio.domain.project;

public enum ProjectStatus {
    ACTIVE,
    IN_PROGRESS,
    ARCHIVED,
    /** Not shown publicly: a draft, or a project taken down for now. */
    HIDDEN
}
