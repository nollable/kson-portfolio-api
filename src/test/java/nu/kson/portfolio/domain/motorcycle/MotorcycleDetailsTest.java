package nu.kson.portfolio.domain.motorcycle;

import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.support.TestMotorcycles;
import org.junit.jupiter.api.Test;

import static nu.kson.portfolio.support.TestMotorcycles.motorcycle;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MotorcycleDetailsTest {

    private final TestMotorcycles m = motorcycle();

    private void assertRejected(String field) {
        assertThatThrownBy(m::details).isInstanceOf(DomainValidationException.class)
                .extracting("field").isEqualTo(field);
    }

    @Test
    void rejectsBlankName() {
        m.name = "  ";
        assertRejected("name");
    }

    @Test
    void rejectsNameOver100Characters() {
        m.name = "x".repeat(101);
        assertRejected("name");
    }

    @Test
    void acceptsEveryTextAtItsLongest() {
        m.name = "x".repeat(100);
        m.summary = m.summaryEn = "x".repeat(300);
        m.description = m.descriptionEn = "x".repeat(5000);
        assertThat(m.details().name()).hasSize(100);
    }

    @Test
    void rejectsModelYearBefore1900() {
        m.modelYear = 1899;
        assertRejected("modelYear");
    }

    @Test
    void acceptsUnknownModelYear() {
        m.modelYear = null;
        assertThat(m.details().modelYear()).isNull();
    }

    @Test
    void rejectsMissingSwedishSummary() {
        m.summary = null;
        assertRejected("summary");
    }

    @Test
    void rejectsSummaryOver300Characters() {
        m.summary = "x".repeat(301);
        assertRejected("summary");
    }

    @Test
    void rejectsEnglishSummaryOver300Characters() {
        m.summaryEn = "x".repeat(301);
        assertRejected("summaryEn");
    }

    @Test
    void missingEnglishSummaryBecomesEmpty() {
        m.summaryEn = null;
        assertThat(m.details().summaryEn()).isEmpty();
    }

    @Test
    void rejectsDescriptionOver5000Characters() {
        m.description = "x".repeat(5001);
        assertRejected("description");
    }

    @Test
    void rejectsEnglishDescriptionOver5000Characters() {
        m.descriptionEn = "x".repeat(5001);
        assertRejected("descriptionEn");
    }

    @Test
    void rejectsMissingStatus() {
        m.status = null;
        assertRejected("status");
    }

    @Test
    void rejectsSoldYearWhenNotSold() {
        m.soldYear = 2019;
        assertRejected("soldYear");
    }

    @Test
    void acceptsSoldWithUnknownYear() {
        assertThat(m.sold(null).details().soldYear()).isNull();
    }

    @Test
    void rejectsSoldYearBeforeAcquiredYear() {
        m.sold(2018).acquiredYear = 2019;
        assertRejected("soldYear");
    }

    @Test
    void acceptsBoughtAndSoldTheSameYear() {
        m.sold(2019).acquiredYear = 2019;
        assertThat(m.details().soldYear()).isEqualTo(2019);
    }

    @Test
    void rejectsMissingEngineSound() {
        m.engineSound = null;
        assertRejected("engineSound");
    }

    @Test
    void rejectsSoldYearWhenPlanned() {
        m.status = MotorcycleStatus.PLANNED;
        m.soldYear = 2019;
        assertRejected("soldYear");
    }

    @Test
    void keepsTheSpotOfAMotorcycleInTheGarage() {
        assertThat(m.spot(GarageSpot.LEFT_1).details().garageSpot()).isEqualTo(GarageSpot.LEFT_1);
    }

    @Test
    void aSoldMotorcycleLeavesItsSpot() {
        assertThat(m.spot(GarageSpot.LEFT_1).sold(null).details().garageSpot()).isNull();
    }

    @Test
    void rejectsMoreThan12Specs() {
        m.specs = TestMotorcycles.specs(13);
        assertRejected("specs");
    }

    @Test
    void accepts12Specs() {
        m.specs = TestMotorcycles.specs(12);
        assertThat(m.details().specs()).hasSize(12);
    }

    @Test
    void rejectsMissingFallbackShape() {
        m.fallbackShape = null;
        assertRejected("fallbackShape");
    }

    @Test
    void rejectsNegativeSortOrder() {
        m.sortOrder = -1;
        assertRejected("sortOrder");
    }
}
