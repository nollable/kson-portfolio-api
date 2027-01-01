package nu.kson.portfolio.domain.stats;

import java.util.List;

/**
 * The parts of the site that the activity page groups clicks by. A click belongs to the first area whose
 * click prefix it has, and to {@link #START} when no other area claims it, so a new button is never lost.
 */
public enum SiteArea {
    /** The motorcycle garage and the motorcycles' own pages. */
    GARAGE(List.of("page:mc"), List.of("fun:garage-", "fun:bike-", "fun:secret-", "fun:fuse-box")),
    PROJECTS(List.of("section:projekt", "page:projects:"), List.of("project:")),
    /** The contact card and the CV. */
    CONTACT(List.of("section:kontakt"), List.of("contact:")),
    /** The homelab, its map with the game, and the deploys. */
    HOMELAB(List.of("section:homelab", "section:karta"),
            List.of("fun:map:", "fun:unplug:", "fun:overclock", "fun:game:", "fun:deploys", "fun:view:")),
    /** The top of the start page, the menu, the terminal and the small things. */
    START(List.of("page:home"), List.of());

    private final List<String> views;
    private final List<String> clicks;

    SiteArea(List<String> views, List<String> clicks) {
        this.views = views;
        this.clicks = clicks;
    }

    public static SiteArea ofClick(String target) {
        for (SiteArea area : values()) {
            if (area.clicks.stream().anyMatch(target::startsWith)) {
                return area;
            }
        }
        return START;
    }

    /** Whether someone with this page view or section has reached the area. */
    public boolean isReachedBy(String target) {
        return views.stream().anyMatch(target::startsWith);
    }
}
