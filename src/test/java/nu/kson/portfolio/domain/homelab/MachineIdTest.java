package nu.kson.portfolio.domain.homelab;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class MachineIdTest {

    @ParameterizedTest
    @CsvSource({"Homelab Pi5,homelab-pi5", "Räksmörgås,raksmorgas", "'  -- NAS (källaren) -- ',nas-kallaren", "A.B_C,a-b-c"})
    void theIdIsTheNameInPlainLetters(String name, String id) {
        assertThat(MachineId.fromName(name, Set.of())).isEqualTo(id);
    }

    @Test
    void aTakenIdGetsTheNextFreeNumber() {
        assertThat(MachineId.fromName("Pi", Set.of("pi", "pi-2"))).isEqualTo("pi-3");
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "机器", "!!!"})
    void aNameWithoutPlainLettersStillGetsAnId(String name) {
        assertThat(MachineId.fromName(name, Set.of())).isEqualTo("machine");
    }

    /** PUT /api/admin/machines/order is something else. */
    @Test
    void theIdIsNeverTheAddressOfTheOrder() {
        assertThat(MachineId.fromName("Order", Set.of())).isEqualTo("order-2");
    }

    /** One of these characters becomes four letters, so sixty of them are far too many. */
    @Test
    void aLongIdIsCutAndStillUnique() {
        String name = "㏂".repeat(60);
        String first = MachineId.fromName(name, Set.of());
        String second = MachineId.fromName(name, Set.of(first));

        assertThat(first).hasSizeLessThanOrEqualTo(64);
        assertThat(second).hasSizeLessThanOrEqualTo(64).endsWith("-2").isNotEqualTo(first);
        assertThat(isValid(first)).isTrue();
        assertThat(isValid(second)).isTrue();
    }

    private static boolean isValid(String id) {
        return new Machine(id, "Name", "", null, MachineKind.PI, new MachineAddress("192.0.2.10", 61208), null, null,
                false, true, false, 65, 0, 0).id().equals(id);
    }
}
