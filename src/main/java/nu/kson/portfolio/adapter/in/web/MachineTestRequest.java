package nu.kson.portfolio.adapter.in.web;

/** @param port null is 61208 */
public record MachineTestRequest(String address, Integer port) {
}
