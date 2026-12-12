package nu.kson.portfolio.support;

import nu.kson.portfolio.application.stats.port.out.DailySaltStore;

import java.time.LocalDate;
import java.util.Map;
import java.util.TreeMap;

/** Works like the Postgres adapter: keeps the first candidate per day and drops earlier days. Counts the calls. */
public class InMemorySaltStore implements DailySaltStore {

    public final Map<LocalDate, byte[]> salts = new TreeMap<>();
    public int calls;

    @Override
    public byte[] saltFor(LocalDate day, byte[] candidate) {
        calls++;
        salts.keySet().removeIf(d -> d.isBefore(day));
        return salts.computeIfAbsent(day, d -> candidate.clone());
    }
}
