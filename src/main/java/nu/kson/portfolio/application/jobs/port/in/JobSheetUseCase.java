package nu.kson.portfolio.application.jobs.port.in;

import java.util.List;

/** Excel in and out. */
public interface JobSheetUseCase {

    /** Reads the first sheet. A row that is already stored is skipped, so the same file can be imported again. */
    ImportResult importSheet(byte[] xlsx);

    byte[] exportSheet();

    /** @param notes what was guessed or left out, in Swedish, for the owner to read */
    record ImportResult(int imported, int skipped, List<String> notes) {
    }
}
