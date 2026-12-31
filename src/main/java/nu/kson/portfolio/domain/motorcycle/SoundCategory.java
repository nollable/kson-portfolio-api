package nu.kson.portfolio.domain.motorcycle;

import java.util.Set;

/** What a sound is for, and with that where it can be heard. */
public enum SoundCategory {
    /** Chosen by a motorcycle, and not placed in the garage. */
    ENGINE(0.5),
    MUSIC(0.5, SoundPlacement.SPEAKERS),
    /** Heard once, so it can be a short click. */
    EFFECT(0.05, SoundPlacement.LAMP, SoundPlacement.POOL),
    AMBIENCE(0.5, SoundPlacement.BACKGROUND);

    private final double minSeconds;
    private final Set<SoundPlacement> placements;

    SoundCategory(double minSeconds, SoundPlacement... placements) {
        this.minSeconds = minSeconds;
        this.placements = Set.of(placements);
    }

    double minSeconds() {
        return minSeconds;
    }

    boolean canBeAt(SoundPlacement placement) {
        return placement != null && placements.contains(placement);
    }
}
