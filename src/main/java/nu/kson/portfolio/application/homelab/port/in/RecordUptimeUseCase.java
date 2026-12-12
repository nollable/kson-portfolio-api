package nu.kson.portfolio.application.homelab.port.in;

public interface RecordUptimeUseCase {
    /** Stores whether each machine answers right now, and drops samples older than the retention. */
    void recordSample();
}
