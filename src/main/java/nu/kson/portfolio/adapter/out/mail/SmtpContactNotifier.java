package nu.kson.portfolio.adapter.out.mail;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import nu.kson.portfolio.application.contact.port.out.ContactNotificationException;
import nu.kson.portfolio.application.contact.port.out.ContactNotifier;
import nu.kson.portfolio.domain.contact.ContactMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

import java.io.UnsupportedEncodingException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.format.DateTimeFormatter;

/**
 * Mails a contact message as plain text over SMTP (Resend in production). Reply-To is the visitor,
 * so replying in the mail client goes straight to them, while From stays on our own verified domain.
 * The sender is optional: without spring.mail.host, or without the addresses, nothing is sent.
 */
@Component
public class SmtpContactNotifier implements ContactNotifier {

    private static final Logger log = LoggerFactory.getLogger(SmtpContactNotifier.class);
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final ObjectProvider<JavaMailSender> senders;
    private final ContactMailProperties properties;

    public SmtpContactNotifier(ObjectProvider<JavaMailSender> senders, ContactMailProperties properties) {
        this.senders = senders;
        this.properties = properties;
    }

    @Override
    public void notify(long id, ContactMessage message, Instant receivedAt) {
        JavaMailSender sender = senders.getIfAvailable();
        if (!properties.enabled() || sender == null) {
            log.info("Mail is not configured, contact message {} is only stored", id);
            return;
        }
        try {
            MimeMessage mime = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mime, false, StandardCharsets.UTF_8.name());
            helper.setFrom(properties.from());
            helper.setTo(properties.to());
            InternetAddress replyTo = new InternetAddress(message.email(), message.name(), StandardCharsets.UTF_8.name());
            replyTo.validate();
            helper.setReplyTo(replyTo);
            helper.setSubject(properties.subjectPrefix() + message.subject());
            helper.setText(body(id, message, receivedAt), false);
            sender.send(mime);
        } catch (MessagingException | UnsupportedEncodingException | MailException e) {
            throw new ContactNotificationException("Could not mail contact message " + id, e);
        }
    }

    private String body(long id, ContactMessage message, Instant receivedAt) {
        StringBuilder text = new StringBuilder()
                .append("Från:    ").append(message.name()).append(" <").append(message.email()).append(">\n");
        if (message.company() != null) {
            text.append("Företag: ").append(message.company()).append('\n');
        }
        return text.append("Ämne:    ").append(message.subject()).append('\n')
                .append("Mottaget: ").append(TIME.format(receivedAt.atZone(properties.zoneId())))
                .append(" (meddelande ").append(id).append(")\n\n")
                .append(message.message()).append('\n')
                .toString();
    }
}
