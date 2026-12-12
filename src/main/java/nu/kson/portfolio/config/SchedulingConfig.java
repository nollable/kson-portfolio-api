package nu.kson.portfolio.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/** Turns on @Scheduled, used by the uptime sampler. */
@Configuration
@EnableScheduling
public class SchedulingConfig {
}
