package nu.kson.portfolio.adapter.in.web;

import java.util.List;

/** Every machine exactly once, hidden ones included, in the new order. */
public record MachineOrderRequest(List<String> ids) {
}
