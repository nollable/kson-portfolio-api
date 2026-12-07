package nu.kson.portfolio.adapter.out.homeassistant;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.Map;

/** Response from GET /api/states/{entity_id}. Snake_case names match the JSON on purpose. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record HaStateResponse(String entity_id, String state, Map<String, Object> attributes) {
}
