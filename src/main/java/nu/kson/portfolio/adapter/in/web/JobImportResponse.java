package nu.kson.portfolio.adapter.in.web;

import java.util.List;

public record JobImportResponse(int imported, int skipped, List<String> notes) {
}
