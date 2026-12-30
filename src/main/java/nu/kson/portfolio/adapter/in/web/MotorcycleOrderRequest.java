package nu.kson.portfolio.adapter.in.web;

import java.util.List;

/** Every motorcycle exactly once, first in the garage first. */
public record MotorcycleOrderRequest(List<String> slugs) {
}
