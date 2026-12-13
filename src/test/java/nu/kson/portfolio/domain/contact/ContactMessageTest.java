package nu.kson.portfolio.domain.contact;

import nu.kson.portfolio.domain.DomainValidationException;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ContactMessageTest {

    private static ContactMessage message(String name, String email, String subject, String text, String company) {
        return new ContactMessage(name, email, subject, text, company);
    }

    private static void assertInvalid(String field, Runnable create) {
        assertThatThrownBy(create::run)
                .isInstanceOf(DomainValidationException.class)
                .extracting(e -> ((DomainValidationException) e).getField())
                .isEqualTo(field);
    }

    @Test
    void trimsEveryField() {
        ContactMessage m = message("  Anna  ", " anna@example.com ", " Hej ", "  Ett jobb?  ", "  Acme  ");
        assertThat(m).isEqualTo(new ContactMessage("Anna", "anna@example.com", "Hej", "Ett jobb?", "Acme"));
    }

    @Test
    void aBlankCompanyBecomesNull() {
        assertThat(message("Anna", "anna@example.com", "Hej", "Text", "   ").company()).isNull();
        assertThat(message("Anna", "anna@example.com", "Hej", "Text", null).company()).isNull();
    }

    @Test
    void rejectsABlankName() {
        assertInvalid("name", () -> message("  ", "anna@example.com", "Hej", "Text", null));
    }

    @Test
    void rejectsATooLongName() {
        assertInvalid("name", () -> message("a".repeat(101), "anna@example.com", "Hej", "Text", null));
    }

    @Test
    void acceptsANameOfExactlyTheMaxLength() {
        assertThat(message("a".repeat(100), "anna@example.com", "Hej", "Text", null).name()).hasSize(100);
    }

    @Test
    void rejectsAMissingEmail() {
        assertInvalid("email", () -> message("Anna", null, "Hej", "Text", null));
    }

    @Test
    void rejectsAnEmailWithoutAt() {
        assertInvalid("email", () -> message("Anna", "anna.example.com", "Hej", "Text", null));
    }

    @Test
    void rejectsAnEmailWithoutADotInTheDomain() {
        assertInvalid("email", () -> message("Anna", "anna@localhost", "Hej", "Text", null));
    }

    @Test
    void rejectsAnEmailThatWouldBecomeSeveralAddresses() {
        assertInvalid("email", () -> message("Anna", "a@b.se,evil@x.se", "Hej", "Text", null));
        assertInvalid("email", () -> message("Anna", "x,anna@example.com", "Hej", "Text", null));
        assertInvalid("email", () -> message("Anna", "Anna <anna@example.com>", "Hej", "Text", null));
    }

    @Test
    void rejectsLineBreaksInTheSubject() {
        assertInvalid("subject", () -> message("Anna", "anna@example.com", "Hej\r\nBcc: evil@x.se", "Text", null));
    }

    @Test
    void rejectsLineBreaksInTheName() {
        assertInvalid("name", () -> message("Anna\nBcc: evil@x.se", "anna@example.com", "Hej", "Text", null));
    }

    @Test
    void rejectsATooLongSubject() {
        assertInvalid("subject", () -> message("Anna", "anna@example.com", "s".repeat(151), "Text", null));
    }

    @Test
    void rejectsABlankMessage() {
        assertInvalid("message", () -> message("Anna", "anna@example.com", "Hej", " \n ", null));
    }

    @Test
    void rejectsATooLongMessage() {
        assertInvalid("message", () -> message("Anna", "anna@example.com", "Hej", "m".repeat(5001), null));
    }

    @Test
    void theMessageKeepsLineBreaksAsNewlines() {
        assertThat(message("Anna", "anna@example.com", "Hej", "Rad 1\r\nRad 2\rRad 3", null).message())
                .isEqualTo("Rad 1\nRad 2\nRad 3");
    }

    @Test
    void rejectsOtherControlCharactersInTheMessage() {
        assertInvalid("message", () -> message("Anna", "anna@example.com", "Hej", "Text\u0000", null));
    }

    @Test
    void rejectsATooLongCompany() {
        assertInvalid("company", () -> message("Anna", "anna@example.com", "Hej", "Text", "c".repeat(101)));
    }
}
