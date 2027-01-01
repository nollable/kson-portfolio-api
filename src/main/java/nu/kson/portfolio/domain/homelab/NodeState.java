package nu.kson.portfolio.domain.homelab;

/** RESTING is a machine that may be turned off and does not answer. That is not an outage. */
public enum NodeState {
    ONLINE,
    OFFLINE,
    RESTING
}
