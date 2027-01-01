package nu.kson.portfolio.adapter.in.web;

/**
 * A machine as it is saved in admin. The id is made from the name when it is created.
 *
 * @param role       in Swedish
 * @param roleEn     null or empty shows the Swedish one in English too
 * @param kind       PI, LAPTOP or SERVER
 * @param port       null is 61208
 * @param diskMount  null shows no disk
 * @param tempSensor null shows no temperature
 * @param tempWarn   null is 65
 * @param version    the version that was read. Required by PUT, ignored by POST
 */
public record MachineRequest(String displayName, String role, String roleEn, String kind, String address, Integer port,
                             String diskMount, String tempSensor, Boolean maySleep, Boolean visible, Boolean onMap,
                             Integer tempWarn, Long version) {
}
