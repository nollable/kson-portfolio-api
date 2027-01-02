package nu.kson.portfolio.adapter.in.web;

import java.util.UUID;

/**
 * @param round    made by the browser when the round starts, and sent again when it ends
 * @param game     k-race, cones, snake or router
 * @param track    only in K-race
 * @param bike     only in games with a choice of bike
 * @param seconds  time played so far
 * @param finished whether the round was played to the end
 * @param session  the browser tab's random session id; optional
 */
public record GameRoundRequest(UUID round, String game, String track, String bike, int seconds, boolean finished,
                               String session) {
}
