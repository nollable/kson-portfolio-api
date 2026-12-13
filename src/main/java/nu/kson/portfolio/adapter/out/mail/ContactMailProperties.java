package nu.kson.portfolio.adapter.out.mail;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.ZoneId;

/**
 * Where contact messages are mailed. The SMTP server itself is spring.mail.* (MAIL_HOST and friends).
 *
 * @param to            the site owner's inbox (CONTACT_TO)
 * @param from          a sender on the verified domain, e.g. kontakt@kson.nu (CONTACT_FROM)
 * @param subjectPrefix put before the visitor's subject, so the mails are easy to filter
 * @param zone          the time zone the received time is shown in
 */
@ConfigurationProperties("contact.mail")
public record ContactMailProperties(String to, String from, String subjectPrefix, String zone) {

    public ContactMailProperties {
        to = to == null ? "" : to.trim();
        from = from == null ? "" : from.trim();
        subjectPrefix = subjectPrefix == null ? "[kson.nu] " : subjectPrefix;
        zone = zone == null || zone.isBlank() ? "Europe/Stockholm" : zone;
    }

    /** Without both addresses the messages are only stored. */
    public boolean enabled() {
        return !to.isEmpty() && !from.isEmpty();
    }

    public ZoneId zoneId() {
        return ZoneId.of(zone);
    }
}
