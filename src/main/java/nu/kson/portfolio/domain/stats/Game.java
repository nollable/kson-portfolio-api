package nu.kson.portfolio.domain.stats;

import nu.kson.portfolio.domain.DomainValidationException;

import java.util.Arrays;

/** The games on the site. */
public enum Game {
    K_RACE("k-race"),
    /** KONtrollförlust, in the garage. */
    CONES("cones"),
    /** Luftslangen, in the garage. */
    SNAKE("snake"),
    /** Skydda routern, on the network map. */
    ROUTER("router");

    private final String id;

    Game(String id) {
        this.id = id;
    }

    /** The name the browser uses. */
    public String id() {
        return id;
    }

    public static Game of(String id) {
        return Arrays.stream(values()).filter(game -> game.id.equals(id)).findFirst()
                .orElseThrow(() -> new DomainValidationException("game", "Unknown game"));
    }
}
