package nu.kson.portfolio.adapter.out.spreadsheet;

import nu.kson.portfolio.application.jobs.port.out.JobSheetFormat;
import nu.kson.portfolio.domain.DomainValidationException;
import org.dhatim.fastexcel.Workbook;
import org.dhatim.fastexcel.Worksheet;
import org.dhatim.fastexcel.reader.Cell;
import org.dhatim.fastexcel.reader.ReadableWorkbook;
import org.springframework.stereotype.Component;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Stream;

/** Reads and writes xlsx with fastexcel. */
@Component
public class XlsxJobSheetFormat implements JobSheetFormat {

    @Override
    public List<Row> read(byte[] xlsx) {
        try (ReadableWorkbook workbook = new ReadableWorkbook(new ByteArrayInputStream(xlsx));
             Stream<org.dhatim.fastexcel.reader.Row> stream = workbook.getFirstSheet().openStream()) {
            List<Row> rows = new ArrayList<>();
            Map<Integer, String> headers = null;
            for (org.dhatim.fastexcel.reader.Row row : (Iterable<org.dhatim.fastexcel.reader.Row>) stream::iterator) {
                Map<Integer, String> values = values(row);
                if (values.isEmpty()) {
                    continue;
                }
                if (headers == null) {
                    headers = values;
                    headers.replaceAll((i, header) -> header.toLowerCase(Locale.ROOT));
                    continue;
                }
                Map<String, String> cells = new HashMap<>();
                for (Map.Entry<Integer, String> e : values.entrySet()) {
                    cells.put(headers.getOrDefault(e.getKey(), "kolumn " + (e.getKey() + 1)), e.getValue());
                }
                rows.add(new Row(row.getRowNum(), cells));
            }
            return rows;
        } catch (IOException | RuntimeException e) {
            throw new DomainValidationException("file", "Filen gick inte att läsa. Är det en .xlsx-fil?");
        }
    }

    private static Map<Integer, String> values(org.dhatim.fastexcel.reader.Row row) {
        Map<Integer, String> values = new HashMap<>();
        for (Cell cell : row) {
            if (cell == null || cell.getValue() == null) {
                continue;
            }
            String value = cell.getValue() instanceof java.math.BigDecimal number
                    ? number.toPlainString() : cell.getValue().toString().strip();
            if (!value.isEmpty()) {
                values.put(cell.getColumnIndex(), value);
            }
        }
        return values;
    }

    @Override
    public byte[] write(String sheetName, List<String> headers, List<List<Object>> rows) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (Workbook workbook = new Workbook(out, "kson.nu", "1.0")) {
            Worksheet sheet = workbook.newWorksheet(sheetName);
            for (int c = 0; c < headers.size(); c++) {
                sheet.value(0, c, headers.get(c));
                sheet.width(c, 18);
            }
            sheet.range(0, 0, 0, headers.size() - 1).style().bold().fillColor("DDEBDD").set();
            sheet.freezePane(0, 1);
            for (int r = 0; r < rows.size(); r++) {
                for (int c = 0; c < headers.size(); c++) {
                    write(sheet, r + 1, c, rows.get(r).get(c));
                }
            }
            if (!rows.isEmpty()) {
                sheet.setAutoFilter(0, 0, rows.size(), headers.size() - 1);
            }
        } catch (IOException e) {
            throw new UncheckedIOException("Could not write the xlsx file", e);
        }
        return out.toByteArray();
    }

    private static void write(Worksheet sheet, int row, int column, Object value) {
        switch (value) {
            case null -> { }
            case LocalDate date -> {
                sheet.value(row, column, date);
                sheet.style(row, column).format("yyyy-MM-dd").set();
            }
            case Number number -> sheet.value(row, column, number);
            default -> sheet.value(row, column, value.toString());
        }
    }
}
