package nu.kson.portfolio.domain.homelab;

import java.text.Normalizer;
import java.util.Locale;
import java.util.Set;

/** Makes the id of a new machine from its name. It is set once, because the history is saved under it. */
public final class MachineId {

    /** PUT /api/admin/machines/order is the order of them all, so a machine with that id could not be changed. */
    private static final Set<String> RESERVED = Set.of("order");

    /** For a name without a single letter from a to z or digit. */
    private static final String FALLBACK = "machine";

    private MachineId() {
    }

    /** "Räksmörgås 2" is raksmorgas-2. When that is taken it is raksmorgas-2-2, then raksmorgas-2-3 and so on. */
    public static String fromName(String name, Set<String> taken) {
        String plain = Normalizer.normalize(name == null ? "" : name, Normalizer.Form.NFKD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-", "");
        String base = shortened(plain, Machine.MAX_ID);
        if (base.isEmpty()) {
            base = FALLBACK;
        }
        String id = base;
        for (int number = 2; taken.contains(id) || RESERVED.contains(id); number++) {
            String suffix = "-" + number;
            id = shortened(base, Machine.MAX_ID - suffix.length()) + suffix;
        }
        return id;
    }

    private static String shortened(String text, int length) {
        return text.substring(0, Math.min(length, text.length())).replaceAll("-$", "");
    }
}
