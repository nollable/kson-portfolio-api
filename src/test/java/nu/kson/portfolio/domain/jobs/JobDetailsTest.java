package nu.kson.portfolio.domain.jobs;

import nu.kson.portfolio.domain.DomainValidationException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JobDetailsTest {

    private static final LocalDate DAY = LocalDate.of(2026, 12, 1);

    @Test
    void blankTextsBecomeNull() {
        JobDetails details = JobDetails.of(" Acme ", " ", "", null, DAY);
        assertThat(details.company()).isEqualTo("Acme");
        assertThat(details.role()).isNull();
        assertThat(details.url()).isNull();
    }

    @Test
    void aCompanyIsRequired() {
        assertThatThrownBy(() -> JobDetails.of(" ", "Dev", null, null, DAY))
                .isInstanceOf(DomainValidationException.class);
    }

    @ParameterizedTest
    @ValueSource(strings = {"javascript:alert(1)", "ftp://example.com", "example.com", "https://"})
    void onlyHttpAddressesAreAllowed(String url) {
        assertThatThrownBy(() -> JobDetails.of("Acme", null, url, null, DAY))
                .isInstanceOf(DomainValidationException.class);
    }

    @Test
    void aSentApplicationIsGhostedAfterMoreThanTheGivenDays() {
        assertThat(application(JobStatus.SENT).statusAt(DAY.plusDays(30), 30)).isEqualTo(JobStatus.SENT);
        assertThat(application(JobStatus.SENT).statusAt(DAY.plusDays(31), 30)).isEqualTo(JobStatus.GHOSTED);
        assertThat(application(JobStatus.INTERVIEW).statusAt(DAY.plusDays(300), 30)).isEqualTo(JobStatus.INTERVIEW);
    }

    private static JobApplication application(JobStatus status) {
        return new JobApplication(1, JobDetails.of("Acme", null, null, null, DAY), status, DAY, Set.of(status),
                null, Instant.EPOCH, Instant.EPOCH);
    }
}
