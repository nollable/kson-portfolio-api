package nu.kson.portfolio.domain.homelab;

public record ClusterStatus(int nodesReady, int nodesTotal, int podsRunning, double cpuUsagePercent) {
    
    public ClusterStatus {
        if (nodesReady < 0 || nodesTotal < 0 || podsRunning < 0) {
            throw new IllegalArgumentException("All numbers must be >= 0");
        }
        if (nodesReady > nodesTotal) {
            throw new IllegalArgumentException("nodesReady cannot exceed nodesTotal");
        }
        if (!Double.isFinite(cpuUsagePercent) || cpuUsagePercent < 0 || cpuUsagePercent > 100) {
            throw new IllegalArgumentException("cpuUsagePercent must be between 0 and 100");
        }
    }
}
