package nu.kson.portfolio.application.homelab;

import nu.kson.portfolio.application.homelab.port.in.GetHomelabHistoryUseCase;
import nu.kson.portfolio.application.homelab.port.in.GetHomelabSummaryUseCase;
import nu.kson.portfolio.application.homelab.port.out.MetricStore;
import nu.kson.portfolio.domain.homelab.MetricHistory;
import nu.kson.portfolio.domain.homelab.MetricSample;
import nu.kson.portfolio.domain.homelab.NodeHistory;
import nu.kson.portfolio.domain.homelab.NodeStatus;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * The machines are the ones in the public summary, so only their samples are ever read and a hidden machine
 * cannot end up in the answer.
 */
public class HomelabHistoryService implements GetHomelabHistoryUseCase {

    private final GetHomelabSummaryUseCase summaries;
    private final MetricStore store;
    private final Clock clock;

    public HomelabHistoryService(GetHomelabSummaryUseCase summaries, MetricStore store, Clock clock) {
        this.summaries = summaries;
        this.store = store;
        this.clock = clock;
    }

    @Override
    public List<NodeHistory> history() {
        List<NodeStatus> nodes = summaries.getSummary().nodes();
        if (nodes.isEmpty()) {
            return List.of();
        }
        Instant now = clock.instant();
        Map<String, List<MetricSample>> samples = store
                .since(nodes.stream().map(NodeStatus::id).toList(), MetricHistory.start(now)).stream()
                .collect(Collectors.groupingBy(MetricSample::nodeId));
        return nodes.stream()
                .map(node -> new NodeHistory(node.id(), node.displayName(),
                        MetricHistory.points(samples.getOrDefault(node.id(), List.of()), now)))
                .toList();
    }
}
