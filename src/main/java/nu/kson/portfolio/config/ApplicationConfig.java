package nu.kson.portfolio.config;

import nu.kson.portfolio.application.contact.ContactInboxService;
import nu.kson.portfolio.application.contact.ContactRateLimiter;
import nu.kson.portfolio.application.contact.ContactService;
import nu.kson.portfolio.application.contact.port.out.ContactInbox;
import nu.kson.portfolio.application.contact.port.out.ContactMessageStore;
import nu.kson.portfolio.application.contact.port.out.ContactNotifier;
import nu.kson.portfolio.application.contact.port.out.HumanVerifier;
import nu.kson.portfolio.application.deploy.DeployHistoryService;
import nu.kson.portfolio.application.deploy.port.out.DeployReader;
import nu.kson.portfolio.application.deploy.port.out.DeployStore;
import nu.kson.portfolio.application.cv.CvService;
import nu.kson.portfolio.application.homelab.HomelabSummaryService;
import nu.kson.portfolio.application.homelab.UptimeService;
import nu.kson.portfolio.application.homelab.port.in.GetHomelabSummaryUseCase;
import nu.kson.portfolio.application.homelab.port.in.GetNodeReadingsUseCase;
import nu.kson.portfolio.application.homelab.HomelabHistoryService;
import nu.kson.portfolio.application.homelab.port.out.MetricStore;
import nu.kson.portfolio.application.homelab.port.out.UptimeStore;
import nu.kson.portfolio.application.homelab.port.out.ClusterStatusReader;
import nu.kson.portfolio.application.homelab.port.out.NodeStatusReader;
import nu.kson.portfolio.application.homelab.port.out.SensorReader;
import nu.kson.portfolio.adapter.out.filesystem.FileSystemCvStore;
import nu.kson.portfolio.adapter.out.filesystem.FileSystemImageStore;
import nu.kson.portfolio.adapter.out.github.GitHubRepoProperties;
import nu.kson.portfolio.application.jobs.InterviewReminderService;
import nu.kson.portfolio.application.jobs.JobApplicationService;
import nu.kson.portfolio.application.jobs.JobSheetService;
import nu.kson.portfolio.application.jobs.LetterTemplateService;
import nu.kson.portfolio.application.jobs.port.out.InterviewNotifier;
import nu.kson.portfolio.application.jobs.port.out.JobApplicationStore;
import nu.kson.portfolio.application.jobs.port.out.JobSheetFormat;
import nu.kson.portfolio.application.jobs.port.out.LetterTemplateStore;
import nu.kson.portfolio.application.motorcycle.MotorcycleService;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleReader;
import nu.kson.portfolio.application.project.ProjectImageService;
import nu.kson.portfolio.application.project.ProjectService;
import nu.kson.portfolio.application.project.RepoSuggestionService;
import nu.kson.portfolio.application.project.port.out.ProjectRepository;
import nu.kson.portfolio.application.project.port.out.RepoInfoReader;
import nu.kson.portfolio.application.site.SiteService;
import nu.kson.portfolio.application.site.port.in.SiteQueryUseCase;
import nu.kson.portfolio.application.site.port.out.SiteStore;
import nu.kson.portfolio.application.stats.GameStatsService;
import nu.kson.portfolio.application.stats.StatsService;
import nu.kson.portfolio.application.stats.TargetAllowList;
import nu.kson.portfolio.application.stats.TrackedLinkService;
import nu.kson.portfolio.application.stats.VisitorIdentifier;
import nu.kson.portfolio.application.stats.WeeklyReportService;
import nu.kson.portfolio.application.stats.port.out.DailySaltStore;
import nu.kson.portfolio.application.stats.port.out.EventStore;
import nu.kson.portfolio.application.stats.port.out.GameRoundStore;
import nu.kson.portfolio.application.stats.port.out.LinkOpenedNotifier;
import nu.kson.portfolio.application.stats.port.out.TrackedLinkStore;
import nu.kson.portfolio.application.stats.port.out.WeeklyReportSender;
import nu.kson.portfolio.application.visitor.VisitorService;
import nu.kson.portfolio.application.visitor.port.out.VisitorCounter;
import nu.kson.portfolio.application.weather.WeatherService;
import nu.kson.portfolio.application.weather.port.out.ForecastReader;
import nu.kson.portfolio.domain.stats.EventType;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.nio.file.Path;
import java.time.Clock;
import java.util.Map;
import java.util.UUID;

@Configuration
public class ApplicationConfig {

    @Bean
    public Clock clock() {
        return Clock.systemUTC();
    }

    @Bean
    public ProjectService projectService(ProjectRepository repository, Clock clock) {
        return new ProjectService(repository, clock, UUID::randomUUID);
    }

    /** Images land in the same folder WebConfig serves under /api/images/**. */
    @Bean
    public ProjectImageService projectImageService(ImageProperties images) {
        return new ProjectImageService(new FileSystemImageStore(Path.of(images.dir())), UUID::randomUUID,
                images.maxUploadSize().toBytes(), "/api/images/projects/");
    }

    @Bean
    public MotorcycleService motorcycleService(MotorcycleReader reader) {
        return new MotorcycleService(reader);
    }

    @Bean
    public RepoSuggestionService repoSuggestionService(RepoInfoReader reader, Clock clock, GitHubRepoProperties properties) {
        return new RepoSuggestionService(reader, clock, properties.cacheTtl());
    }

    @Bean
    public HomelabSummaryService homelabSummaryService(SensorReader sensors, ClusterStatusReader cluster,
                                                       NodeStatusReader nodes, Clock clock, HomelabProperties properties) {
        return new HomelabSummaryService(sensors, cluster, nodes, clock, properties.cacheTtl(), properties.fetchTimeout());
    }

    /** The same day boundaries as the statistics. */
    @Bean
    public UptimeService uptimeService(GetHomelabSummaryUseCase summaries, GetNodeReadingsUseCase readings,
                                       UptimeStore store, Clock clock, StatsProperties stats, UptimeProperties properties,
                                       MetricStore metrics) {
        return new UptimeService(summaries, readings, store, clock, stats.zoneId(), properties.retention(),
                properties.maxDays(), metrics, properties.metricRetention());
    }

    @Bean
    public HomelabHistoryService homelabHistoryService(GetHomelabSummaryUseCase summaries, MetricStore metrics, Clock clock) {
        return new HomelabHistoryService(summaries, metrics, clock);
    }

    @Bean
    public CvService cvService(CvProperties properties, Clock clock) {
        return new CvService(new FileSystemCvStore(Path.of(properties.dir())), clock, properties.maxUploadSize().toBytes());
    }

    @Bean
    public VisitorIdentifier visitorIdentifier(DailySaltStore salts, Clock clock, StatsProperties properties) {
        return new VisitorIdentifier(salts, clock, properties.zoneId());
    }

    /** Notices are sent on a virtual thread each, so the visit that triggers one never waits for it. */
    @Bean
    public TrackedLinkService trackedLinkService(TrackedLinkStore store, LinkOpenedNotifier notifier, Clock clock) {
        return new TrackedLinkService(store, notifier, command -> Thread.ofVirtual().start(command), clock);
    }

    @Bean
    public VisitorService visitorService(VisitorCounter counter, VisitorIdentifier identifier, TrackedLinkService links) {
        return new VisitorService(counter, identifier, links);
    }

    @Bean
    public StatsService statsService(VisitorIdentifier identifier, EventStore events, Clock clock, StatsProperties properties) {
        TargetAllowList allowList = new TargetAllowList(Map.of(
                EventType.CLICK, properties.clickTargets(),
                EventType.PAGEVIEW, properties.pageTargets(),
                EventType.SECTION, properties.sectionTargets()));
        return new StatsService(identifier, events, clock, properties.zoneId(), allowList, properties.maxDays());
    }

    @Bean
    public GameStatsService gameStatsService(VisitorIdentifier identifier, GameRoundStore rounds, Clock clock,
                                             StatsProperties properties) {
        return new GameStatsService(identifier, rounds, clock, properties.zoneId(), properties.maxDays());
    }

    /** Mailed on Mondays by WeeklyReportScheduler, or on demand from the admin page. */
    @Bean
    public WeeklyReportService weeklyReportService(EventStore events, VisitorCounter visitors, WeeklyReportSender sender,
                                                   Clock clock, StatsProperties properties) {
        return new WeeklyReportService(events, visitors, sender, clock, properties.zoneId());
    }

    @Bean
    public DeployHistoryService deployHistoryService(DeployReader reader, DeployStore store, Clock clock,
                                                     DeployProperties properties, StatsProperties stats) {
        return new DeployHistoryService(reader, store, clock, properties.cacheTtl(), properties.count(), stats.zoneId());
    }

    /** The rate limiter lives in memory, so there must be exactly one: it is created here, with the service. */
    @Bean
    public ContactService contactService(ContactMessageStore store, ContactNotifier notifier, HumanVerifier verifier,
                                         Clock clock, ContactProperties properties) {
        return new ContactService(store, notifier, verifier,
                new ContactRateLimiter(properties.rateLimit(), properties.rateWindow(), clock), clock);
    }

    @Bean
    public ContactInboxService contactInboxService(ContactInbox inbox, Clock clock) {
        return new ContactInboxService(inbox, clock);
    }

    /** The same day boundaries as the statistics. */
    @Bean
    public JobApplicationService jobApplicationService(JobApplicationStore store, Clock clock, StatsProperties stats,
                                                       JobProperties properties) {
        return new JobApplicationService(store, clock, stats.zoneId(), properties.ghostAfterDays());
    }

    @Bean
    public JobSheetService jobSheetService(JobApplicationService applications, JobApplicationStore store,
                                           JobSheetFormat format, Clock clock) {
        return new JobSheetService(applications, store, format, clock);
    }

    @Bean
    public LetterTemplateService letterTemplateService(LetterTemplateStore store, Clock clock) {
        return new LetterTemplateService(store, clock);
    }

    @Bean
    public InterviewReminderService interviewReminderService(JobApplicationStore store, InterviewNotifier notifier,
                                                             Clock clock) {
        return new InterviewReminderService(store, notifier, clock);
    }

    @Bean
    public SiteService siteService(SiteStore store, Clock clock) {
        return new SiteService(store, clock);
    }

    @Bean
    public WeatherService weatherService(ForecastReader reader, SiteQueryUseCase site, Clock clock,
                                         WeatherProperties properties) {
        return new WeatherService(reader, site, clock, properties.cacheTtl());
    }
}
