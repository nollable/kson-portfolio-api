package nu.kson.portfolio.application.stats.port.out;

import java.time.LocalDate;

public interface DailySaltStore {

    /**
     * The salt for the day. Stores {@code candidate} if the day has none yet, so a restart keeps
     * the same salt, and removes the salts of earlier days so old hashes can never be traced back.
     */
    byte[] saltFor(LocalDate day, byte[] candidate);
}
