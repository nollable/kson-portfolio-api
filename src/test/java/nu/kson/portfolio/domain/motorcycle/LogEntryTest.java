package nu.kson.portfolio.domain.motorcycle;

import nu.kson.portfolio.domain.DomainValidationException;
import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;

import static nu.kson.portfolio.support.TestMotorcycles.image;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LogEntryTest {

    private static final UUID ID = UUID.fromString("00000000-0000-0000-0000-000000000001");
    private static final LocalDate DATE = LocalDate.of(2026, 1, 1);

    private static LogEntry entry(String title, String titleEn, String body, String bodyEn, List<LogImage> images) {
        return new LogEntry(ID, DATE, LogCategory.ENGINE, title, titleEn, body, bodyEn, images, 0);
    }

    private static void assertRejected(String field, ThrowingCallable call) {
        assertThatThrownBy(call).isInstanceOf(DomainValidationException.class).extracting("field").isEqualTo(field);
    }

    @Test
    void onlyDateCategoryAndTitleAreRequired() {
        LogEntry entry = entry("Ny kedja", null, null, null, null);
        assertThat(entry.body()).isEmpty();
        assertThat(entry.images()).isEmpty();
    }

    @Test
    void rejectsMissingDate() {
        assertRejected("date", () -> new LogEntry(ID, null, LogCategory.ENGINE, "Ny kedja", "", "", "", List.of(), 0));
    }

    @Test
    void rejectsMissingCategory() {
        assertRejected("category", () -> new LogEntry(ID, DATE, null, "Ny kedja", "", "", "", List.of(), 0));
    }

    @Test
    void rejectsBlankTitle() {
        assertRejected("title", () -> entry(" ", "", "", "", List.of()));
    }

    @Test
    void rejectsTitleOver120Characters() {
        assertRejected("title", () -> entry("x".repeat(121), "", "", "", List.of()));
    }

    @Test
    void rejectsEnglishTitleOver120Characters() {
        assertRejected("titleEn", () -> entry("Ny kedja", "x".repeat(121), "", "", List.of()));
    }

    @Test
    void rejectsBodyOver5000Characters() {
        assertRejected("body", () -> entry("Ny kedja", "", "x".repeat(5001), "", List.of()));
    }

    @Test
    void rejectsEnglishBodyOver5000Characters() {
        assertRejected("bodyEn", () -> entry("Ny kedja", "", "", "x".repeat(5001), List.of()));
    }

    @Test
    void rejectsTheSameImageTwice() {
        MotorcycleImage image = image();
        assertRejected("images", () -> entry("Ny kedja", "", "", "",
                List.of(new LogImage(image, LogImageRole.BEFORE), new LogImage(image, LogImageRole.AFTER))));
    }

    private static LogImage thumbnail(int number) {
        MotorcycleImage image = image();
        return new LogImage(new MotorcycleImage(new UUID(0, number), image.imageUrl(), 40, 30, "", "", false),
                LogImageRole.NORMAL, true, "", "");
    }

    @Test
    void allowsFourThumbnailsButNotFive() {
        List<LogImage> five = IntStream.rangeClosed(1, 5).mapToObj(LogEntryTest::thumbnail).toList();
        assertThat(entry("Ny kedja", "", "", "", five.subList(0, 4)).images()).hasSize(4);
        assertRejected("images", () -> entry("Ny kedja", "", "", "", five));
    }

    @Test
    void rejectsACaptionOver500Characters() {
        assertRejected("caption", () -> new LogImage(image(), LogImageRole.NORMAL, false, "x".repeat(501), ""));
        assertRejected("captionEn", () -> new LogImage(image(), LogImageRole.NORMAL, false, "", "x".repeat(501)));
    }

    @Test
    void rejectsAnImageWithoutRole() {
        assertRejected("role", () -> new LogImage(image(), null));
    }
}
