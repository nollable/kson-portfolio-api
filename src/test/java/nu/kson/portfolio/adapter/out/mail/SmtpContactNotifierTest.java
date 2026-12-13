package nu.kson.portfolio.adapter.out.mail;

import jakarta.mail.Address;
import jakarta.mail.Message;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import nu.kson.portfolio.application.contact.port.out.ContactNotificationException;
import nu.kson.portfolio.domain.contact.ContactMessage;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.support.StaticListableBeanFactory;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;

import java.io.IOException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SmtpContactNotifierTest {

    private static final Instant RECEIVED = Instant.parse("2026-12-13T10:00:00Z");
    private static final ContactMessage MESSAGE =
            new ContactMessage("Anna Åberg", "anna@example.com", "Ett jobb?", "Rad 1\nRad 2", "Acme");
    private static final ContactMailProperties MAIL =
            new ContactMailProperties("me@example.com", "kontakt@kson.nu", null, null);

    /** Keeps the messages instead of talking to an SMTP server. */
    private static final class CapturingSender extends JavaMailSenderImpl {
        final List<MimeMessage> sent = new ArrayList<>();
        boolean fail;

        @Override
        protected void doSend(MimeMessage[] mimeMessages, Object[] originalMessages) {
            if (fail) {
                throw new MailSendException("SMTP down");
            }
            sent.addAll(List.of(mimeMessages));
        }
    }

    private final CapturingSender sender = new CapturingSender();

    private SmtpContactNotifier notifier(ContactMailProperties properties) {
        return new SmtpContactNotifier(
                new StaticListableBeanFactory(Map.of("mailSender", sender)).getBeanProvider(JavaMailSender.class),
                properties);
    }

    private MimeMessage sendOne() {
        notifier(MAIL).notify(42, MESSAGE, RECEIVED);
        assertThat(sender.sent).hasSize(1);
        return sender.sent.getFirst();
    }

    @Test
    void sendsFromOurDomainToTheOwner() throws MessagingException {
        MimeMessage mail = sendOne();
        assertThat(addresses(mail.getFrom())).containsExactly("kontakt@kson.nu");
        assertThat(addresses(mail.getRecipients(Message.RecipientType.TO))).containsExactly("me@example.com");
    }

    @Test
    void replyToIsTheVisitorWithTheirName() throws MessagingException {
        Address[] replyTo = sendOne().getReplyTo();
        assertThat(replyTo).hasSize(1);
        InternetAddress address = (InternetAddress) replyTo[0];
        assertThat(address.getAddress()).isEqualTo("anna@example.com");
        assertThat(address.getPersonal()).isEqualTo("Anna Åberg");
    }

    @Test
    void theSubjectHasThePrefix() throws MessagingException {
        assertThat(sendOne().getSubject()).isEqualTo("[kson.nu] Ett jobb?");
    }

    @Test
    void theBodyHasTheSenderCompanyTimeAndMessage() throws MessagingException, IOException {
        String body = String.valueOf(sendOne().getContent());
        assertThat(body).contains("Anna Åberg <anna@example.com>", "Acme", "2026-12-13 11:00", "meddelande 42",
                "Rad 1\nRad 2");
    }

    @Test
    void nothingIsSentWithoutTheAddresses() {
        notifier(new ContactMailProperties("", "kontakt@kson.nu", null, null)).notify(42, MESSAGE, RECEIVED);
        assertThat(sender.sent).isEmpty();
    }

    @Test
    void nothingIsSentWithoutAMailSender() {
        new SmtpContactNotifier(new StaticListableBeanFactory().getBeanProvider(JavaMailSender.class), MAIL)
                .notify(42, MESSAGE, RECEIVED);
        assertThat(sender.sent).isEmpty();
    }

    @Test
    void aFailedSendBecomesAContactNotificationException() {
        sender.fail = true;
        assertThatThrownBy(() -> notifier(MAIL).notify(42, MESSAGE, RECEIVED))
                .isInstanceOf(ContactNotificationException.class)
                .hasCauseInstanceOf(MailSendException.class);
    }

    private static List<String> addresses(Address[] addresses) {
        return java.util.Arrays.stream(addresses).map(a -> ((InternetAddress) a).getAddress()).toList();
    }
}
