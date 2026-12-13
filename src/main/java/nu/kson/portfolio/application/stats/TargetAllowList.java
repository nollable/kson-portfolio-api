package nu.kson.portfolio.application.stats;

import nu.kson.portfolio.domain.stats.EventType;

import java.util.Collection;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

/**
 * Which targets are counted, per event type. An entry ending in * allows every target that starts
 * with the rest, e.g. {@code project:*}. A type without entries counts nothing.
 */
public final class TargetAllowList {

    private record Entries(List<String> exact, List<String> prefixes) {
        static Entries of(Collection<String> targets) {
            return new Entries(targets.stream().filter(t -> !t.endsWith("*")).toList(),
                    targets.stream().filter(t -> t.endsWith("*")).map(t -> t.substring(0, t.length() - 1)).toList());
        }

        boolean allows(String target) {
            return exact.contains(target) || prefixes.stream().anyMatch(target::startsWith);
        }
    }

    private final Map<EventType, Entries> byType = new EnumMap<>(EventType.class);

    public TargetAllowList(Map<EventType, ? extends Collection<String>> targets) {
        targets.forEach((type, list) -> byType.put(type, Entries.of(list)));
    }

    public static TargetAllowList clicksOnly(Collection<String> clickTargets) {
        return new TargetAllowList(Map.of(EventType.CLICK, clickTargets));
    }

    public boolean allows(EventType type, String target) {
        Entries entries = byType.get(type);
        return entries != null && entries.allows(target);
    }
}
