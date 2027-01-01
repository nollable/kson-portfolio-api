package nu.kson.portfolio.domain.homelab;

import nu.kson.portfolio.domain.DomainValidationException;
import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** The address rules in docs/PLAN-homelab.md. */
class MachineAddressTest {

    private static final AllowedNetworks STANDARD = AllowedNetworks.parse(AllowedNetworks.STANDARD);

    private static void assertRejected(ThrowingCallable call, String field) {
        assertThatThrownBy(call)
                .isInstanceOfSatisfying(DomainValidationException.class, e -> assertThat(e.getField()).isEqualTo(field));
    }

    private static void check(AllowedNetworks networks, String host) {
        networks.check(new MachineAddress(host, MachineAddress.DEFAULT_PORT));
    }

    @Test
    void theStandardPortIsTheOneGlancesUses() {
        assertThat(MachineAddress.DEFAULT_PORT).isEqualTo(61208);
    }

    @ParameterizedTest
    @ValueSource(strings = {"http://192.0.2.10", "https://192.0.2.10/", "192.0.2.10:61208", "192.0.2.10/api", "192.0.2.10@192.0.2.11",
            "192.0.2.10#", "192.0.2.10?"})
    void rejectsUrls(String host) {
        assertRejected(() -> new MachineAddress(host, 61208), "address");
    }

    @ParameterizedTest
    @ValueSource(strings = {"localhost", "pi.local", "example.com", "192.0.2.10.nip.io", "192.0.2.a"})
    void rejectsNames(String host) {
        assertRejected(() -> new MachineAddress(host, 61208), "address");
    }

    @ParameterizedTest
    @ValueSource(strings = {"::1", "[::1]", "::ffff:192.0.2.10", "fe80::1"})
    void rejectsIpv6(String host) {
        assertRejected(() -> new MachineAddress(host, 61208), "address");
    }

    /** Octal, hexadecimal, one number, parts left out and digits from other alphabets. */
    @ParameterizedTest
    @ValueSource(strings = {"0300.0.2.10", "192.0.02.10", "0xc0.0.2.10", "3221225994", "192.0.522", "192.2", "192.0.2.256",
            "192.0.2.", ".192.0.2.10", "192..2.10", "192.0.2.10.1", "-1.0.2.10", "+192.0.2.10", "\u0661\u0669\u0662.0.2.10"})
    void rejectsUnusualWaysToWriteAnAddress(String host) {
        assertRejected(() -> new MachineAddress(host, 61208), "address");
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", " ", " 192.0.2.10", "192.0.2.10 ", "192.0.2.10\n", "192.0.2.10\r\nHost: x"})
    void rejectsEmptyAndWhitespace(String host) {
        assertRejected(() -> new MachineAddress(host, 61208), "address");
    }

    @ParameterizedTest
    @ValueSource(ints = {1024, 61208, 65535})
    void acceptsPortsFrom1024To65535(int port) {
        assertThat(new MachineAddress("192.0.2.10", port).port()).isEqualTo(port);
    }

    @ParameterizedTest
    @ValueSource(ints = {-1, 0, 22, 80, 1023, 65536})
    void rejectsOtherPorts(int port) {
        assertRejected(() -> new MachineAddress("192.0.2.10", port), "port");
    }

    @ParameterizedTest
    @ValueSource(strings = {"192.168.0.0", "192.168.0.255", "100.64.0.0", "100.127.255.255"})
    void acceptsTheHomeNetworkAndTailscale(String host) {
        assertThatCode(() -> check(STANDARD, host)).doesNotThrowAnyException();
    }

    @ParameterizedTest
    @ValueSource(strings = {"192.167.255.255", "192.168.1.0", "100.63.255.255", "100.128.0.0", "10.0.0.1", "8.8.8.8", "192.0.2.10",
            "0.0.0.0", "255.255.255.255"})
    void rejectsOtherNetworks(String host) {
        assertRejected(() -> check(STANDARD, host), "address");
    }

    @ParameterizedTest
    @ValueSource(strings = {"127.0.0.1", "127.1.2.3"})
    void rejectsLoopback(String host) {
        assertRejected(() -> check(STANDARD, host), "address");
    }

    @ParameterizedTest
    @ValueSource(strings = {"169.254.0.1", "169.254.169.254"})
    void rejectsLinkLocal(String host) {
        assertRejected(() -> check(STANDARD, host), "address");
    }

    @ParameterizedTest
    @ValueSource(strings = {"172.17.0.1", "172.18.0.2", "172.31.255.255"})
    void rejectsTheNetworksOfDocker(String host) {
        assertRejected(() -> check(STANDARD, host), "address");
    }

    @Test
    void theConfiguredNetworksReplaceTheStandardOnes() {
        AllowedNetworks configured = AllowedNetworks.parse(List.of("192.0.2.0/24"));

        assertThatCode(() -> check(configured, "192.0.2.10")).doesNotThrowAnyException();
        assertRejected(() -> check(configured, "192.168.0.10"), "address");
    }

    @Test
    void withoutNetworksNothingIsAllowed() {
        assertRejected(() -> check(AllowedNetworks.parse(List.of()), "192.168.0.10"), "address");
    }

    @Test
    void aNetworkCanBeASingleAddress() {
        Ipv4Network one = Ipv4Network.parse("192.0.2.10/32");

        assertThat(one.contains("192.0.2.10")).isTrue();
        assertThat(one.contains("192.0.2.11")).isFalse();
    }

    @Test
    void aNetworkWrittenWithAnAddressInsideItIsTheSameNetwork() {
        assertThat(Ipv4Network.parse("192.0.2.77/24")).isEqualTo(Ipv4Network.parse("192.0.2.0/24"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"192.0.2.0", "192.0.2.0/", "192.0.2.0/33", "192.0.2.0/-1", "192.0.2/24", "home/24", "192.0.2.0/24/8", ""})
    void aNetworkThatCannotBeReadStopsTheStart(String network) {
        assertThatThrownBy(() -> AllowedNetworks.parse(List.of(network))).isInstanceOf(IllegalArgumentException.class);
    }
}
