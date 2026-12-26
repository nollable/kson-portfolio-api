package nu.kson.portfolio.support;

import nu.kson.portfolio.application.site.port.out.SiteStore;
import nu.kson.portfolio.domain.site.SiteSettings;
import nu.kson.portfolio.domain.site.SiteVersion;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/** Behaves like the tables: ids from 1, and a change with a stale draft version does nothing. */
public class InMemorySiteStore implements SiteStore {

    private record Published(SiteVersion version, SiteSettings settings) {
    }

    private final List<Published> history = new ArrayList<>();
    private long lastId;
    private String draftName;
    private StoredDraft draft = new StoredDraft(null, 0, null);

    @Override
    public StoredDraft draft() {
        return draft;
    }

    @Override
    public boolean saveDraft(SiteSettings settings, long expectedVersion, Instant at) {
        if (draft.version() != expectedVersion) {
            return false;
        }
        draft = new StoredDraft(settings, expectedVersion + 1, at);
        return true;
    }

    @Override
    public boolean restoreDraft(SiteSettings settings, String name, long expectedVersion, Instant at) {
        if (!saveDraft(settings, expectedVersion, at)) {
            return false;
        }
        draftName = name;
        return true;
    }

    @Override
    public boolean clearDraft(long expectedVersion, Instant at) {
        return restoreDraft(null, null, expectedVersion, at);
    }

    @Override
    public boolean publishDraft(long expectedVersion, String comment, Instant at) {
        SiteSettings settings = draft.settings();
        String name = draftName;
        if (settings == null || !clearDraft(expectedVersion, at)) {
            return false;
        }
        history.addFirst(new Published(new SiteVersion(++lastId, at, name, comment), settings));
        return true;
    }

    @Override
    public Optional<SiteSettings> latestPublished() {
        return history.stream().findFirst().map(Published::settings);
    }

    @Override
    public Optional<SiteSettings> published(long versionId) {
        return history.stream().filter(p -> p.version().id() == versionId).findFirst().map(Published::settings);
    }

    @Override
    public List<SiteVersion> versions() {
        return history.stream().map(Published::version).toList();
    }

    @Override
    public boolean describeVersion(long versionId, String name, String comment) {
        for (int i = 0; i < history.size(); i++) {
            SiteVersion old = history.get(i).version();
            if (old.id() == versionId) {
                history.set(i, new Published(new SiteVersion(versionId, old.publishedAt(), name, comment),
                        history.get(i).settings()));
                return true;
            }
        }
        return false;
    }

    @Override
    public boolean deleteVersion(long versionId) {
        return history.stream().skip(1).filter(p -> p.version().id() == versionId).findFirst()
                .map(history::remove).orElse(false);
    }
}
