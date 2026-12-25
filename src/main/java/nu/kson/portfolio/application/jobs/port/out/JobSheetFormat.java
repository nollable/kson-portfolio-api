package nu.kson.portfolio.application.jobs.port.out;

import java.util.List;
import java.util.Map;

/** An xlsx file as plain rows. */
public interface JobSheetFormat {

    /**
     * The rows under the header row of the first sheet, by header in lower case. Empty cells are left out,
     * and a column without a header is called "kolumn 8" and so on. Dates come as Excel's day number.
     *
     * @throws nu.kson.portfolio.domain.DomainValidationException when the file is not a readable xlsx file
     */
    List<Row> read(byte[] xlsx);

    byte[] write(String sheet, List<String> headers, List<List<Object>> rows);

    /** @param number the row number in the file, as Excel shows it */
    record Row(int number, Map<String, String> cells) {
    }
}
