package nu.kson.portfolio.domain.homelab;

import nu.kson.portfolio.domain.DomainValidationException;
import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MachineTest {

    private static final MachineAddress ADDRESS = new MachineAddress("192.0.2.10", 61208);

    private static Machine machine(String id, String name, String roleEn, String diskMount, int tempWarn) {
        return new Machine(id, name, null, roleEn, MachineKind.SERVER, ADDRESS, diskMount, null, false, true, false, tempWarn, 0, 0);
    }

    private static void assertRejected(ThrowingCallable call, String field) {
        assertThatThrownBy(call)
                .isInstanceOfSatisfying(DomainValidationException.class, e -> assertThat(e.getField()).isEqualTo(field));
    }

    @Test
    void emptyTextsAreTheSameAsMissing() {
        Machine machine = machine("nas", " NAS ", " ", "", 65);
        assertThat(machine.displayName()).isEqualTo("NAS");
        assertThat(machine.role()).isEmpty();
        assertThat(machine.roleEn()).isNull();
        assertThat(machine.diskMount()).isNull();
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "Pi", "pi 5", "-pi", "pi-", "pi--5", "pi/5", "å"})
    void rejectsOtherIdsThanLowercaseWithHyphens(String id) {
        assertRejected(() -> machine(id, "Pi", null, null, 65), "id");
    }

    @Test
    void rejectsATooLongId() {
        assertRejected(() -> machine("x".repeat(65), "Pi", null, null, 65), "id");
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "  "})
    void rejectsAnEmptyName(String name) {
        assertRejected(() -> machine("pi", name, null, null, 65), "displayName");
    }

    @Test
    void rejectsATooLongName() {
        assertRejected(() -> machine("pi", "x".repeat(61), null, null, 65), "displayName");
    }

    @Test
    void rejectsATextWithANulCharacter() {
        assertRejected(() -> machine("pi", "Pi", null, "/data\0", 65), "diskMount");
    }

    @ParameterizedTest
    @ValueSource(ints = {40, 65, 100})
    void acceptsAWarningFrom40To100Degrees(int degrees) {
        assertThat(machine("pi", "Pi", null, null, degrees).tempWarn()).isEqualTo(degrees);
    }

    @ParameterizedTest
    @ValueSource(ints = {39, 101})
    void rejectsOtherWarnings(int degrees) {
        assertRejected(() -> machine("pi", "Pi", null, null, degrees), "tempWarn");
    }

    @Test
    void rejectsAMissingKind() {
        assertRejected(() -> new Machine("pi", "Pi", "", null, null, ADDRESS, null, null, false, true, true, 65, 0, 0), "kind");
    }
}
