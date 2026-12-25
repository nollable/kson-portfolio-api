package nu.kson.portfolio.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** @param ghostAfterDays an application without an answer for longer than this is shown as ghosted */
@ConfigurationProperties("jobs")
public record JobProperties(Integer ghostAfterDays) {

    public JobProperties {
        ghostAfterDays = ghostAfterDays == null ? 30 : Math.max(1, ghostAfterDays);
    }
}
