package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.motorcycle.Motorcycle;
import nu.kson.portfolio.domain.motorcycle.MotorcycleDetails;
import nu.kson.portfolio.domain.motorcycle.MotorcycleProfile;
import nu.kson.portfolio.domain.motorcycle.SpecRow;

import java.util.List;

final class AdminMotorcycleWebMapper {

    private AdminMotorcycleWebMapper() {
    }

    static AdminMotorcycleResponse toResponse(MotorcycleProfile profile) {
        MotorcycleDetailResponse d = MotorcycleWebMapper.toDetail(profile);
        Motorcycle m = profile.motorcycle();
        return new AdminMotorcycleResponse(d.slug(), d.name(), d.modelYear(), d.summary(), d.summaryEn(), d.status(),
                d.acquiredYear(), d.soldYear(), d.garageSpot(), d.engineSound(), d.engineRecording(), d.fallbackShape(), d.sprite(),
                d.description(), d.descriptionEn(), d.fuseBox(), d.specs(), d.images(), d.log(),
                m.details().hidden(), m.details().sortOrder(), m.version(), m.createdAt(), m.updatedAt());
    }

    /** The sort order is not part of the form, so the service sets it. */
    static MotorcycleDetails toDetails(AdminMotorcycleRequest r) {
        return new MotorcycleDetails(r.name(), r.modelYear(), r.summary(), r.summaryEn(), r.description(),
                r.descriptionEn(), r.status(), required("hidden", r.hidden()), r.acquiredYear(), r.soldYear(),
                r.garageSpot(), r.engineSound(), r.engineRecordingId(), required("fuseBox", r.fuseBox()), toSpecs(r.specs()),
                r.fallbackShape(), 0);
    }

    static long toExpectedVersion(AdminMotorcycleRequest request) {
        return required("version", request.version());
    }

    private static List<SpecRow> toSpecs(List<SpecRowRequest> rows) {
        return rows == null ? List.of() : rows.stream().map(AdminMotorcycleWebMapper::toSpec).toList();
    }

    private static SpecRow toSpec(SpecRowRequest row) {
        SpecRowRequest r = required("specs", row);
        return new SpecRow(r.label(), r.labelEn(), r.value(), r.valueEn());
    }

    /** A left out {@code hidden} must never be read as false, since that would publish a hidden motorcycle. */
    private static <T> T required(String field, T value) {
        if (value == null) {
            throw new DomainValidationException(field, field + " is required");
        }
        return value;
    }
}
