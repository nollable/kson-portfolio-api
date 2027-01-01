package nu.kson.portfolio.domain.homelab;

import nu.kson.portfolio.domain.DomainValidationException;

import java.util.Objects;
import java.util.regex.Pattern;

/**
 * A machine in the homelab, as it is set up in admin. The address, diskMount and tempSensor are only for admin:
 * {@link NodeStatus} is what visitors get.
 *
 * @param role       in Swedish, may be empty
 * @param roleEn     null when the Swedish one is shown in English too
 * @param diskMount  the disk to show, as Glances names it, or null
 * @param tempSensor the sensor to show, as Glances names it, or null
 * @param maySleep   it may be turned off without that being an outage
 * @param tempWarn   the temperature is a warning from here, in degrees Celsius
 * @param uid        given by the database and never used again, unlike the id. 0 until the machine is saved
 */
public record Machine(String id, String displayName, String role, String roleEn, MachineKind kind,
                      MachineAddress address, String diskMount, String tempSensor, boolean maySleep, boolean visible,
                      boolean onMap, int tempWarn, int position, long version, long uid) {

    public static final int DEFAULT_TEMP_WARN = 65;
    public static final int MIN_TEMP_WARN = 40;
    public static final int MAX_TEMP_WARN = 100;

    static final int MAX_ID = 64;
    private static final Pattern ID = Pattern.compile("[a-z0-9]+(-[a-z0-9]+)*");

    public Machine {
        if (id == null || id.length() > MAX_ID || !ID.matcher(id).matches()) {
            throw new DomainValidationException("id", "Must be lowercase letters, digits and hyphens, at most " + MAX_ID);
        }
        displayName = text("displayName", displayName, 60);
        if (displayName == null) {
            throw new DomainValidationException("displayName", "Must not be empty");
        }
        role = Objects.requireNonNullElse(text("role", role, 120), "");
        roleEn = text("roleEn", roleEn, 120);
        if (kind == null) {
            throw new DomainValidationException("kind", "Must be PI, LAPTOP or SERVER");
        }
        if (address == null) {
            throw new DomainValidationException("address", "Must not be empty");
        }
        diskMount = text("diskMount", diskMount, 200);
        tempSensor = text("tempSensor", tempSensor, 100);
        if (tempWarn < MIN_TEMP_WARN || tempWarn > MAX_TEMP_WARN) {
            throw new DomainValidationException("tempWarn", "Must be between " + MIN_TEMP_WARN + " and " + MAX_TEMP_WARN);
        }
        if (position < 0) {
            throw new DomainValidationException("position", "Must not be negative");
        }
    }

    /** A machine that is not saved yet. */
    public Machine(String id, String displayName, String role, String roleEn, MachineKind kind, MachineAddress address,
                   String diskMount, String tempSensor, boolean maySleep, boolean visible, boolean onMap, int tempWarn,
                   int position, long version) {
        this(id, displayName, role, roleEn, kind, address, diskMount, tempSensor, maySleep, visible, onMap, tempWarn,
                position, version, 0);
    }

    /** Stripped, and null when there is nothing left. Postgres cannot store a NUL character. */
    private static String text(String field, String value, int maxLength) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String text = value.strip();
        if (text.length() > maxLength) {
            throw new DomainValidationException(field, "At most " + maxLength + " characters");
        }
        if (text.indexOf('\0') >= 0) {
            throw new DomainValidationException(field, "Must not contain a NUL character");
        }
        return text;
    }
}
