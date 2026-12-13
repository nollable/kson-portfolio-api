package nu.kson.portfolio.domain.contact;

import nu.kson.portfolio.domain.DomainValidationException;

import java.util.regex.Pattern;

/**
 * A message from the contact form, trimmed and checked, so an instance is always valid.
 * Name, email, subject and company end up in mail headers, so they may not contain line breaks
 * or other control characters (header injection). The message keeps its line breaks, as \n.
 *
 * @param company optional; null when it was left empty
 */
public record ContactMessage(String name, String email, String subject, String message, String company) {

    public static final int NAME_MAX = 100;
    public static final int EMAIL_MAX = 254;
    public static final int SUBJECT_MAX = 150;
    public static final int MESSAGE_MAX = 5000;
    public static final int COMPANY_MAX = 100;

    /** One @, a dot in the domain, and none of the characters that would let one field become several addresses. */
    private static final String ADDRESS_CHAR = "[^\\s@,;:<>()\\[\\]\"\\\\]";
    private static final Pattern EMAIL =
            Pattern.compile("^" + ADDRESS_CHAR + "+@" + ADDRESS_CHAR + "+\\." + ADDRESS_CHAR + "{2,}$");
    private static final Pattern CONTROL = Pattern.compile("\\p{Cntrl}");
    private static final Pattern CONTROL_EXCEPT_NEWLINE_AND_TAB = Pattern.compile("[\\p{Cntrl}&&[^\\n\\t]]");

    public ContactMessage {
        name = singleLine("name", name, NAME_MAX, true);
        email = singleLine("email", email, EMAIL_MAX, true);
        if (!EMAIL.matcher(email).matches()) {
            throw new DomainValidationException("email", "Email address is not valid");
        }
        subject = singleLine("subject", subject, SUBJECT_MAX, true);
        message = text(message);
        company = singleLine("company", company, COMPANY_MAX, false);
    }

    private static String singleLine(String field, String value, int max, boolean required) {
        String trimmed = value == null ? "" : value.strip();
        if (trimmed.isEmpty()) {
            if (required) {
                throw new DomainValidationException(field, capitalized(field) + " is required");
            }
            return null;
        }
        if (trimmed.length() > max) {
            throw new DomainValidationException(field, capitalized(field) + " may be at most " + max + " characters");
        }
        if (CONTROL.matcher(trimmed).find()) {
            throw new DomainValidationException(field, capitalized(field) + " may not contain line breaks or control characters");
        }
        return trimmed;
    }

    private static String text(String value) {
        String normalized = value == null ? "" : value.replace("\r\n", "\n").replace('\r', '\n').strip();
        if (normalized.isEmpty()) {
            throw new DomainValidationException("message", "Message is required");
        }
        if (normalized.length() > MESSAGE_MAX) {
            throw new DomainValidationException("message", "Message may be at most " + MESSAGE_MAX + " characters");
        }
        if (CONTROL_EXCEPT_NEWLINE_AND_TAB.matcher(normalized).find()) {
            throw new DomainValidationException("message", "Message may not contain control characters");
        }
        return normalized;
    }

    private static String capitalized(String field) {
        return Character.toUpperCase(field.charAt(0)) + field.substring(1);
    }
}
