package nu.kson.portfolio.adapter.in.scheduling;

import nu.kson.portfolio.application.homelab.port.in.RecordUptimeUseCase;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Records the machines' uptime every five minutes. Off with homelab.uptime.enabled=false, e.g. in tests.
 * The first sample waits a minute, so a restart does not count as a flood of samples.
 */
@Component
@ConditionalOnProperty(prefix = "homelab.uptime", name = "enabled", havingValue = "true", matchIfMissing = true)
public class UptimeSampler {

    private static final Logger log = LoggerFactory.getLogger(UptimeSampler.class);

    private final RecordUptimeUseCase uptime;

    public UptimeSampler(RecordUptimeUseCase uptime) {
        this.uptime = uptime;
    }

    @Scheduled(initialDelayString = "${homelab.uptime.initial-delay-ms:60000}",
            fixedDelayString = "${homelab.uptime.interval-ms:300000}")
    public void sample() {
        try {
            uptime.recordSample();
        } catch (RuntimeException e) {
            // Never let one failed sample stop the schedule.
            log.warn("Could not record uptime: {}", e.getMessage());
        }
    }
}
