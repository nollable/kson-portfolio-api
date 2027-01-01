package nu.kson.portfolio.domain.stats;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class SiteAreaTest {

    @ParameterizedTest
    @CsvSource({
            "fun:garage-bike:gs-550, GARAGE", "fun:fuse-box, GARAGE", "fun:secret-1, GARAGE", "fun:bike-photo:gs-550, GARAGE",
            "project:kson-rental:demo, PROJECTS", "contact:cv, CONTACT", "fun:map:router, HOMELAB", "fun:game:play, HOMELAB", "fun:view:machines, HOMELAB", "fun:view:deploys, HOMELAB",
            "nav:projekt, START", "fun:avatar, START", "something:new, START"})
    void everyClickBelongsToOneArea(String target, SiteArea area) {
        assertThat(SiteArea.ofClick(target)).isEqualTo(area);
    }

    @Test
    void aMotorcyclePageReachesTheGarageOnly() {
        assertThat(SiteArea.values()).filteredOn(area -> area.isReachedBy("page:mc:gs-550")).containsExactly(SiteArea.GARAGE);
    }

    @Test
    void comparesWithTheSameAreaInTheEarlierPeriod() {
        List<AreaStats> now = List.of(new AreaStats(SiteArea.GARAGE, 9, 5, 0, List.of()), new AreaStats(SiteArea.START, 9, 1, 0, List.of()));
        List<AreaStats> before = List.of(new AreaStats(SiteArea.GARAGE, 7, 3, 0, List.of()));
        assertThat(AreaStats.compared(now, before)).extracting(AreaStats::previousClickers).containsExactly(3L, 0L);
    }
}
