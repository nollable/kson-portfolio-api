package nu.kson.portfolio.adapter.in.scheduling;

import org.junit.jupiter.api.Test;

import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

class UptimeSamplerTest {

    @Test
    void callsTheUseCase() {
        AtomicInteger calls = new AtomicInteger();
        new UptimeSampler(calls::incrementAndGet).sample();
        assertThat(calls).hasValue(1);
    }

    @Test
    void aFailureNeverEscapesSoTheScheduleKeepsRunning() {
        UptimeSampler sampler = new UptimeSampler(() -> {
            throw new IllegalStateException("database down");
        });
        assertThatCode(sampler::sample).doesNotThrowAnyException();
    }
}
