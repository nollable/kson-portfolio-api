package nu.kson.portfolio.application.homelab;

import nu.kson.portfolio.application.homelab.port.in.GetHomelabSummaryUseCase;
import nu.kson.portfolio.application.homelab.port.out.ClusterStatusReader;
import nu.kson.portfolio.application.homelab.port.out.SensorReader;
import nu.kson.portfolio.domain.homelab.ClusterStatus;
import nu.kson.portfolio.domain.homelab.HomelabStatus;
import nu.kson.portfolio.domain.homelab.HomelabSummary;
import nu.kson.portfolio.domain.homelab.SensorReading;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;

public class HomelabSummaryService implements GetHomelabSummaryUseCase {

    private final SensorReader sensorReader;
    private final ClusterStatusReader clusterReader;
    private final Clock clock;
    private final Duration cacheTtl;

    private HomelabSummary cached;          // last returned summary
    private Instant cachedAt;               // when it was produced
    private HomelabSummary lastSuccessful;  // last ONLINE or DEGRADED summary

    public HomelabSummaryService(SensorReader sensorReader, ClusterStatusReader clusterReader, Clock clock, Duration cacheTtl) {
        this.sensorReader = sensorReader;
        this.clusterReader = clusterReader;
        this.clock = clock;
        this.cacheTtl = cacheTtl;
    }

    @Override
    public synchronized HomelabSummary getSummary() {
        Instant now = clock.instant();
        
        if (cached != null && now.isBefore(cachedAt.plus(cacheTtl))) {
            return cached;
        }
        
        List<SensorReading> sensorsResult = List.of();
        ClusterStatus clusterResult = null;
        boolean sensorsFailed = false;
        boolean clusterFailed = false;
        
        try {
            sensorsResult = sensorReader.readSensors();
        } catch (RuntimeException e) {
            sensorsFailed = true;
        }
        
        try {
            clusterResult = clusterReader.readClusterStatus();
        } catch (RuntimeException e) {
            clusterFailed = true;
        }
        
        HomelabStatus status;
        if (!sensorsFailed && !clusterFailed) {
            status = HomelabStatus.ONLINE;
        } else if (sensorsFailed || clusterFailed) {
            status = HomelabStatus.DEGRADED;
        } else {
            // This shouldn't happen, but just in case
            status = HomelabStatus.OFFLINE;
        }
        
        // Create the new summary
        HomelabSummary result;
        
        // If both failed and we had a previous successful result, return stale version
        if (sensorsFailed && clusterFailed && lastSuccessful != null) {
            result = lastSuccessful.asStale();
        } else if (sensorsFailed && clusterFailed && lastSuccessful == null) {
            // Both failed and no previous success - return offline summary
            result = HomelabSummary.offline(now);
        } else {
            // Create normal result
            result = new HomelabSummary(status, sensorsResult, clusterResult, now, false);
            
            // If ONLINE or DEGRADED, store it as last successful
            if (status == HomelabStatus.ONLINE || status == HomelabStatus.DEGRADED) {
                lastSuccessful = result;
            }
        }
        
        cached = result;
        cachedAt = now;
        return result;
    }
}
