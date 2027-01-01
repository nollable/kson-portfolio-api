package nu.kson.portfolio.domain.deploy;

import java.time.LocalDate;

public record DeployDay(LocalDate day, int count) {
}
